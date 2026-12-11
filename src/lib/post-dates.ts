// Scheduled news posts (UR-072). A post is live when it is not a draft and its date, read as a
// calendar day, is today or earlier in the UK. A future-dated post stays out of every page,
// list, topic page and the sitemap until the first build on or after that day.
const londonDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/London", dateStyle: "short" });

/** Today's date in the UK as YYYY-MM-DD (handles GMT and BST). */
export const ukToday = (now: Date | number = Date.now()) => londonDate.format(now);

/** The calendar day a post is dated, as YYYY-MM-DD. Dates without a time are read as that day. */
export const postDay = (date: Date) => date.toISOString().slice(0, 10);

type PostLike = { data: { date: Date; draft?: boolean } };

/** One build time for the whole build, so every page agrees on which posts are live. */
export const postBuildTime = Date.now();

export const isLivePost = (post: PostLike, now: Date | number = postBuildTime) =>
  !post.data.draft && postDay(post.data.date) <= ukToday(now);
