import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Icon } from '../../components/ui';
import { formatClock, type TimedLine } from '../../data/courseDetail';
import { playbackSpeeds as rates } from '../../data/settings';

export type PlayerHandle = { seek: (sec: number, play?: boolean) => void; time: () => number };

/**
 * Lesson / Video Player. There is no video file in the kit, so playback is simulated with a clock
 * over the poster frame; controls, captions, speed, seeking and fullscreen behave like a real player.
 */
export const VideoPlayer = forwardRef<
  PlayerHandle,
  {
    poster: string;
    label: string;
    duration: number;
    initialTime: number;
    transcript: TimedLine[];
    initialRate?: number;
    showSubtitles?: boolean;
    initialPlaying?: boolean;
    onProgress: (sec: number) => void;
    onEnded: () => void;
    /** Called on every tick; keep it cheap. */
    onTime?: (sec: number) => void;
    endSlot?: React.ReactNode;
  }
>(function VideoPlayer({ poster, label, duration, initialTime, transcript, initialRate = 1, showSubtitles = false, initialPlaying = false, onProgress, onEnded, onTime, endSlot }, ref) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(Math.min(initialTime, duration));
  const [playing, setPlaying] = useState(initialPlaying);
  const [rateIndex, setRateIndex] = useState(() => Math.max(0, rates.indexOf(initialRate)));
  const [captions, setCaptions] = useState(showSubtitles);
  const [fullscreen, setFullscreen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const timeRef = useRef(time);
  timeRef.current = time;
  const ended = time >= duration;

  const seek = useCallback(
    (sec: number) => setTime(Math.max(0, Math.min(duration, sec))),
    [duration],
  );

  useImperativeHandle(ref, () => ({
    seek: (sec, play = true) => {
      seek(sec);
      if (play) setPlaying(true);
      rootRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    time: () => timeRef.current,
  }));

  // Playback clock.
  useEffect(() => {
    if (!playing || dragging) return;
    const tick = 250;
    const id = window.setInterval(() => {
      setTime((t) => Math.min(duration, t + (tick / 1000) * rates[rateIndex]));
    }, tick);
    return () => window.clearInterval(id);
  }, [playing, dragging, rateIndex, duration]);

  useEffect(() => {
    if (ended && playing) {
      setPlaying(false);
      onEnded();
    }
  }, [ended, playing, onEnded]);

  useEffect(() => {
    onTime?.(time);
  }, [time, onTime]);

  // Report position every few seconds of play and whenever playback stops.
  const lastSaved = useRef(time);
  useEffect(() => {
    if (Math.abs(time - lastSaved.current) >= 5 || !playing) {
      lastSaved.current = time;
      onProgress(time);
    }
  }, [time, playing, onProgress]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = () => {
    if (ended) {
      setTime(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  };

  const timeFromPointer = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * duration;
  };

  const caption = [...transcript].reverse().find((l) => l.at <= time);
  const pct = (time / duration) * 100;

  return (
    <div
      ref={rootRef}
      className={`player ${playing ? 'is-playing' : ''} ${fullscreen ? 'is-fullscreen' : ''}`}
      tabIndex={0}
      aria-label={`Video player: ${label}`}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget && e.key !== 'Escape') return;
        const k = e.key.toLowerCase();
        if (k === ' ' || k === 'k') toggle();
        else if (k === 'arrowright') seek(time + 5);
        else if (k === 'arrowleft') seek(time - 5);
        else if (k === 'l') seek(time + 10);
        else if (k === 'j') seek(time - 10);
        else if (k === 'f') toggleFullscreen();
        else if (k === 'c') setCaptions((c) => !c);
        else return;
        e.preventDefault();
      }}
    >
      <img className="player__poster" src={poster} alt="" />
      <div className="player__shade" onClick={toggle} />

      <div className="player__pill t-label-sm">
        <Icon name="playerPillPlay" size={14} />
        {label}
      </div>

      {!playing && !ended && (
        <button className="player__big-play" onClick={toggle} aria-label={time > 0 ? 'Resume' : 'Play'}>
          <Icon name="playerPlayBig" size={32} />
        </button>
      )}

      {ended && endSlot && <div className="player__end">{endSlot}</div>}

      {captions && caption && !ended && (
        <p className="player__caption t-body" aria-live="polite">
          {caption.text}
        </p>
      )}

      <div className="player__controls">
        <button className="player__btn" onClick={toggle} aria-label={playing ? 'Pause' : ended ? 'Replay' : 'Play'}>
          {playing ? <span className="player__pause" aria-hidden /> : <Icon name="playerPlay" size={18} />}
        </button>
        <span className="t-label-sm player__time">
          {formatClock(time)} / {formatClock(duration)}
        </span>
        <div
          ref={trackRef}
          className="player__scrub"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${formatClock(time)} of ${formatClock(duration)}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            seek(timeFromPointer(e.clientX));
          }}
          onPointerMove={(e) => dragging && seek(timeFromPointer(e.clientX))}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') seek(time + 5);
            else if (e.key === 'ArrowLeft') seek(time - 5);
            else if (e.key === 'Home') seek(0);
            else if (e.key === 'End') seek(duration);
            else return;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div className="player__played" style={{ width: `${pct}%` }} />
          <span className="player__knob" style={{ left: `calc(${pct}% - 6px)` }}>
            <Icon name="playerKnob" size={12} />
          </span>
        </div>
        <button
          className={`player__btn ${captions ? 'is-on' : ''}`}
          onClick={() => setCaptions((c) => !c)}
          aria-pressed={captions}
          aria-label="Captions"
          title="Captions (C)"
        >
          <Icon name="playerCc" size={18} />
        </button>
        <button
          className="player__btn player__rate t-label-sm"
          onClick={() => setRateIndex((i) => (i + 1) % rates.length)}
          aria-label={`Playback speed ${rates[rateIndex]}x`}
          title="Playback speed"
        >
          {rates[rateIndex]}x
        </button>
        <button className="player__btn" onClick={toggleFullscreen} aria-label={fullscreen ? 'Exit full screen' : 'Full screen'} title="Full screen (F)">
          <Icon name="playerFullscreen" size={18} />
        </button>
      </div>
    </div>
  );
});
