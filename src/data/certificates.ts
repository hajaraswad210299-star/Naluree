import type { EnrolledCourse } from './courses';
import { formatDate } from '../lib/format';

export const certificateIssuer = 'Naluree Academy';

export type Certificate = {
  id: string;
  recipient: string;
  course: EnrolledCourse;
  issued: Date;
  project?: string;
  quizAverage?: number;
  skills: string[];
};

export const certificateDetails: Record<string, Pick<Certificate, 'quizAverage' | 'skills'>> = {
  'ux-research-fundamentals': {
    quizAverage: 91,
    skills: ['Research questions', 'Participant recruiting', 'Interview guides', 'Usability testing', 'Affinity mapping'],
  },
};

export const certificateDate = (date: Date) => formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' });
export const certificateEarnedDate = (date: Date) => formatDate(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

export function certificateLinkedInUrl(certificate: Certificate, publicUrl?: string) {
  const linkedin = new URL('https://www.linkedin.com/profile/add');
  linkedin.search = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: certificate.course.title,
    organizationName: certificateIssuer,
    issueYear: String(certificate.issued.getFullYear()),
    issueMonth: String(certificate.issued.getMonth() + 1),
    certId: certificate.id,
    ...(publicUrl ? { certUrl: publicUrl } : {}),
  }).toString();
  return linkedin.href;
}

