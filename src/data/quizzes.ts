/** Mock quiz bank. Questions 7, 9 and 14 of "Chart types check" are the ones the design shows. */

export type QuizQuestion = {
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
};

export type QuizDef = {
  courseId: string;
  lesson: number;
  title: string; // without the "Quiz: " prefix
  limitSec: number;
  passMark: number; // percent
  maxAttempts: number;
  classAverage: number; // percent
  author: string;
  questions: QuizQuestion[];
};

const q = (prompt: string, options: string[], correct: number, explanation: string): QuizQuestion => ({
  prompt,
  options,
  correct,
  explanation,
});

const chartTypes: QuizQuestion[] = [
  q('Which chart best shows how monthly revenue changed over two years?', ['Line chart', 'Pie chart', 'Treemap', 'Word cloud'], 0, 'Change over continuous time reads best as a line, because the slope carries the trend.'),
  q('You want to show the share of each of 3 product lines in one year. Which is acceptable?', ['Scatter plot', 'Pie or donut chart', 'Histogram', 'Box plot'], 1, 'With only a few parts of one whole, a pie or donut is readable. Past five or six slices, switch to bars.'),
  q('Which chart shows the distribution of order values?', ['Line chart', 'Histogram', 'Stacked bar', 'Map'], 1, 'A histogram bins a single measure so you can see where most values fall and how far the tail goes.'),
  q('To check whether discount and profit are related, you would use a…', ['Scatter plot', 'Bullet chart', 'Pie chart', 'Text table'], 0, 'A scatter plot puts one measure on each axis so a relationship (or the lack of one) is visible as a pattern.'),
  q('Which chart compares actual sales to a target for each rep?', ['Bullet chart', 'Area chart', 'Pie chart', 'Packed bubbles'], 0, 'A bullet chart shows the actual as a bar and the target as a marker on the same scale.'),
  q('Sales by state should be shown on a map when…', ['Location itself matters to the question', 'There are more than 10 states', 'You want exact values', 'Colors are needed'], 0, 'Use a map only when geography answers the question; otherwise a sorted bar chart compares values more precisely.'),
  q(
    'You need to compare total sales across 12 regions so managers can spot the top and bottom performers. Which chart is the clearest choice?',
    ['Pie chart with 12 slices', 'Horizontal bar chart sorted by sales', 'Line chart with one point per region', 'Scatter plot of sales against region'],
    1,
    'Sorted bars put every region on one baseline, so the top and bottom performers are obvious at a glance.',
  ),
  q('What is the main risk of a dual-axis chart?', ['It cannot show two measures', 'Readers may compare two different scales as if they were one', 'It only works with dates', 'It hides the legend'], 1, 'Two axes invite false comparisons. Label both axes clearly or use two small charts instead.'),
  q(
    "You want to show how one category's share changes over 5 years. Which chart fits best?",
    ['Pie chart for each year', '100% stacked area chart', 'Scatter plot', 'Histogram'],
    1,
    'A pie per year makes the change hard to read. A 100% stacked area keeps one baseline so the trend is easy to follow.',
  ),
  q('Which chart shows the median and spread of delivery days per region?', ['Box plot', 'Pie chart', 'Line chart', 'Map'], 0, 'A box plot shows the median, the middle 50% and outliers for each group side by side.'),
  q('A highlight table is most useful when…', ['You need exact numbers and a quick sense of high and low', 'You show a trend over time', 'You show parts of a whole', 'There is only one value'], 0, 'Color on a table points the eye to extremes while keeping exact values readable.'),
  q('Which change makes a bar chart easier to read?', ['Sort bars by value', 'Use a 3D effect', 'Start the axis at 50', 'Give every bar a different color'], 0, 'Sorting turns the chart into a ranking. 3D, cut axes and rainbow colors all distort comparison.'),
  q('When should a bar axis start at zero?', ['Always', 'Only for negative values', 'Never', 'Only on maps'], 0, 'Bar length encodes the value, so a cut axis exaggerates differences.'),
  q(
    'A dashboard has 8 KPIs. What should be the largest element?',
    ['All KPIs at equal size', 'The one KPI that answers the main question', 'The company logo', 'The filter panel'],
    1,
    'Equal sizes give no reading order. Make the KPI that answers the main question largest and let the rest support it.',
  ),
  q('Which chart is best for a running total across the year?', ['Line or area chart of the cumulative value', 'Pie chart', 'Scatter plot', 'Histogram'], 0, 'A running total is a time series, so a line or area chart shows its growth clearly.'),
  q('Too many colors in one chart usually…', ['Make categories harder to tell apart', 'Improve accessibility', 'Make sorting unnecessary', 'Reduce load time'], 0, 'Past about seven hues, colors become hard to tell apart. Highlight what matters and grey out the rest.'),
  q('Which chart compares two years of sales for each category?', ['Side-by-side bars', 'Pie chart', 'Map', 'Word cloud'], 0, 'Grouped bars put the two years next to each other on the same baseline.'),
  q(
    'A stakeholder wants to see sales and profit ratio by sub-category. What works best?',
    ['A bar for sales colored by profit ratio', 'Two pie charts', 'A line chart', 'A packed bubble chart'],
    0,
    'Bar length answers "how much", and a diverging color answers "how profitable", in one compact view.',
  ),
  q('Which is a good use of a treemap?', ['Showing many categories nested in a hierarchy', 'Showing a trend', 'Comparing two values precisely', 'Showing a correlation'], 0, 'Treemaps fit many nested parts in a small space, at the cost of precise comparison.'),
  q('What should a chart title do?', ['State the question or the takeaway', 'Repeat the field names', 'Be left empty', 'Name the data source only'], 0, 'A title that states the takeaway tells readers what to look for before they read the axes.'),
];

const foundations: QuizQuestion[] = [
  q('In Tableau, which fields are usually aggregated?', ['Measures', 'Dimensions', 'Filters', 'Parameters'], 0, 'Measures are numeric and get aggregated, for example SUM(Sales). Dimensions slice them.'),
  q('Blue pills on a shelf are…', ['Discrete', 'Continuous', 'Calculated', 'Hidden'], 0, 'Blue means discrete and creates headers; green means continuous and creates axes.'),
  q('What does connecting "live" mean?', ['Queries run against the source each time', 'Data is copied once', 'The workbook is published', 'Only extracts are used'], 0, 'A live connection queries the source directly, so you always see current data.'),
  q('Where do you drag a field to create rows of headers?', ['Rows shelf', 'Marks card', 'Pages shelf', 'Tooltip'], 0, 'Fields on Rows create the vertical structure of the view.'),
  q('Why visualize data instead of showing a table?', ['Patterns and outliers are seen faster', 'Tables are not allowed', 'Charts are always exact', 'It removes the need for data'], 0, 'People spot patterns in position and length much faster than in columns of numbers.'),
  q('Which file type keeps both the workbook and its data?', ['.twbx', '.twb', '.csv', '.tds'], 0, 'A packaged workbook (.twbx) bundles the extract and files with the workbook.'),
  q('Which data type is Order Date?', ['Date', 'String', 'Geographic', 'Boolean'], 0, 'Dates get their own type so Tableau can build year, quarter and month hierarchies.'),
  q('What does the Marks card control?', ['How each mark looks: color, size, label, detail', 'The data source', 'Workbook permissions', 'Dashboard size'], 0, 'The Marks card sets the mark type and encodes fields as color, size, label, detail and tooltip.'),
];

const finalCheck: QuizQuestion[] = [chartTypes[6], chartTypes[13], chartTypes[1], foundations[1], chartTypes[3], chartTypes[11], foundations[0], chartTypes[4], chartTypes[19], chartTypes[8]];

const tableau = 'data-visualization-tableau';

export const quizzes: QuizDef[] = [
  { courseId: tableau, lesson: 6, title: 'Foundations check', limitSec: 10 * 60, passMark: 70, maxAttempts: 2, classAverage: 81, author: 'Dr. Rina Putri', questions: foundations },
  { courseId: tableau, lesson: 16, title: 'Chart types check', limitSec: 15 * 60, passMark: 70, maxAttempts: 2, classAverage: 78, author: 'Dr. Rina Putri', questions: chartTypes },
  { courseId: tableau, lesson: 23, title: 'Final check', limitSec: 12 * 60, passMark: 70, maxAttempts: 2, classAverage: 74, author: 'Dr. Rina Putri', questions: finalCheck },
];

export const getQuiz = (courseId: string, lesson: number) => quizzes.find((x) => x.courseId === courseId && x.lesson === lesson) ?? null;

/** Saved attempt in progress. answers[i] is the chosen option index, or null. */
export type QuizAttempt = {
  answers: (number | null)[];
  flagged: number[];
  current: number;
  remainingSec: number;
  startedAt: number;
};

export type QuizResult = {
  answers: (number | null)[];
  correct: number;
  total: number;
  score: number; // percent
  timeSec: number;
  submittedAt: number;
  attemptsUsed: number;
};

/** The design opens mid-attempt on question 7 with 09:42 left and question 4 flagged. */
export const seedAttempts: Record<string, QuizAttempt> = {
  [`${tableau}/16`]: {
    answers: [0, 1, 1, 0, 0, 0, 1, ...Array(13).fill(null)],
    flagged: [3],
    current: 6,
    remainingSec: 9 * 60 + 42,
    startedAt: new Date(2026, 9, 23, 8, 55).getTime(),
  },
};

/** The design's result: 17 of 20 in 11:24 on Oct 22, missing questions 9, 14 and 18. */
export const seedResults: Record<string, QuizResult> = {
  [`${tableau}/16`]: {
    answers: chartTypes.map((x, i) => (i === 8 ? 0 : i === 13 ? 0 : i === 17 ? 1 : x.correct)),
    correct: 17,
    total: 20,
    score: 85,
    timeSec: 11 * 60 + 24,
    submittedAt: new Date(2026, 9, 22, 16, 30).getTime(),
    attemptsUsed: 1,
  },
  [`${tableau}/6`]: {
    answers: foundations.map((x, i) => (i === 5 ? 1 : x.correct)),
    correct: 7,
    total: 8,
    score: 88,
    timeSec: 6 * 60 + 5,
    submittedAt: new Date(2026, 9, 8, 19, 10).getTime(),
    attemptsUsed: 1,
  },
};
