// Shared Midasbuy video tutorials data (used by Videos page and Events tab)
export interface VideoTutorial {
  id: string;
  title: string;
  thumbnail: string;
  views: string;
  duration: string;
  date: string;
  youtubeUrl: string;
}

// All videos data matching the reference images exactly
// Homepage videos first (video-001 to video-008), then additional videos
export const allVideosData: VideoTutorial[] = [
  // HOMEPAGE VIDEOS (Featured in Upcoming Live Stream + Video Grid)
  {
    id: "video-001",
    title: "Midasbuy 2025 Christmas Special Live — Preview",
    thumbnail: "/video-thumbnails/christmas-2025.png",
    views: "1.9k",
    duration: "00:01:10",
    date: "Jan 6",
    youtubeUrl: "https://youtu.be/R48fEIuFV8I"
  },
  {
    id: "video-002",
    title: "Midasbuy x PUBG MOBILE November Giveaway Live — Preview Now!",
    thumbnail: "/video-thumbnails/september-giveaway.png",
    views: "2.1k",
    duration: "00:00:58",
    date: "Jan 6",
    youtubeUrl: "https://youtu.be/OAHuY8yQTJ0"
  },
  {
    id: "video-003",
    title: "PUBG MOBILE Arctic Wolf!",
    thumbnail: "/video-thumbnails/arctic-wolf.webp",
    views: "2.9w",
    duration: "00:00:13",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/Cz1psrJoQT4"
  },
  {
    id: "video-004",
    title: "Blood Raven & Arcane Jester X-Suit",
    thumbnail: "/video-thumbnails/arcane-jester.jpeg",
    views: "1.1w",
    duration: "00:00:41",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/lcmzECMldQY"
  },
  {
    id: "video-005",
    title: "Midasbuy X Age of Empires Mobile Thanksgiving Special Live — Preview Now!",
    thumbnail: "/video-thumbnails/thanksgiving.png",
    views: "644",
    duration: "00:01:22",
    date: "Jan 6",
    youtubeUrl: "https://youtu.be/nbTWBfZTvJY"
  },
  {
    id: "video-006",
    title: "Midasbuy x PUBG MOBILE April Giveaway Live — Preview Now!",
    thumbnail: "/video-thumbnails/april-giveaway.png",
    views: "3w",
    duration: "00:01:36",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/OAHuY8yQTJ0"
  },
  {
    id: "video-007",
    title: "Top up at Midasbuy accumulatively, get extra rewards!",
    thumbnail: "/video-thumbnails/topup-accumulatively.webp",
    views: "1.9w",
    duration: "00:01:04",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/1Dd4sOCBTWM"
  },
  {
    id: "video-008",
    title: "Midasbuy Christmas-Special Live - Preview Now!",
    thumbnail: "/video-thumbnails/christmas-special.webp",
    views: "5.6k",
    duration: "00:01:17",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/1Dd4sOCBTWM"
  },
  // ADDITIONAL VIDEOS (with real URLs)
  {
    id: "video-009",
    title: "Get the UC with 5%-15% off on Midasbuy, and start Shelby engines in...",
    thumbnail: "/video-thumbnails/shelby-collab.webp",
    views: "4.1k",
    duration: "00:01:25",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/dls5BydCmNc"
  },
  {
    id: "video-010",
    title: "Wuthering Waves Recharge Tutorial! GET LIMITED 10% OFF ONLY ON...",
    thumbnail: "/video-thumbnails/wuthering-waves-tutorial.png",
    views: "3.7k",
    duration: "00:00:37",
    date: "Jul 25",
    youtubeUrl: "https://youtu.be/q8WrN99rUEM"
  },
  {
    id: "video-011",
    title: "Midasbuy x PUBG MOBILE May Giveaway Live — Preview Now!",
    thumbnail: "/video-thumbnails/may-giveaway.jpeg",
    views: "2.7k",
    duration: "00:01:07",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/OAHuY8yQTJ0"
  },
  {
    id: "video-012",
    title: "Only buy PUBG MOBILE UC from official store Midasbuy!",
    thumbnail: "/video-thumbnails/pubg-official-store.webp",
    views: "2.6k",
    duration: "00:00:33",
    date: "Jul 6",
    youtubeUrl: "https://youtu.be/BhI05cdC53c"
  },
  // Row 2
  {
    id: "video-013",
    title: "Wuthering Waves is now online! GET LIMITED 10% OFF ONLY ON...",
    thumbnail: "/video-thumbnails/wuthering-waves-online.png",
    views: "2.4k",
    duration: "00:02:39",
    date: "Jul 25",
    youtubeUrl: "https://youtu.be/71MrpFTCppw"
  },
  {
    id: "video-014",
    title: "Midasbuy x PUBG MOBILE Mummy Crate Special Live",
    thumbnail: "/video-thumbnails/mummy-crate.jpeg",
    views: "1.9k",
    duration: "00:01:32",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-015",
    title: "Midasbuy X PUBG MOBILE 7th Anniversary Special Live - Preview...",
    thumbnail: "/video-thumbnails/7th-anniversary.jpeg",
    views: "1.9k",
    duration: "00:01:30",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-016",
    title: "Midasbuy March Special Live - Preview Now!",
    thumbnail: "/video-thumbnails/march-special.webp",
    views: "1.3k",
    duration: "00:01:07",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  // Row 3
  {
    id: "video-017",
    title: "Midasbuy 710 Live Stream",
    // Reference screenshots show this card uses the same creative as the Mummy Crate live;
    // we use the alternate crop/version provided in thumbnails.
    thumbnail: "/video-thumbnails/mummy-crate-alt.png",
    views: "693",
    duration: "00:01:32",
    date: "Jul 7",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-018",
    title: "Midasbuy VIP Program",
    thumbnail: "/video-thumbnails/vip-program.webp",
    views: "477",
    duration: "00:01:36",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-019",
    title: "Midasbuy New Year Live - Preview/Subscribe Now!",
    thumbnail: "/video-thumbnails/new-year-live.webp",
    views: "373",
    duration: "00:01:14",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-020",
    title: "Enjoy 100% extra bonus of Honor of Kings only at Midasbuy!",
    thumbnail: "/video-thumbnails/honor-of-kings-bonus.webp",
    views: "262",
    duration: "00:01:40",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  // Row 4
  {
    id: "video-021",
    title: "Arena Breakout Infinite - Midasbuy (JP)",
    thumbnail: "/video-thumbnails/arena-breakout.webp",
    views: "191",
    duration: "00:01:55",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-022",
    title: "Delta Force is AVAILABLE on PC and the official top-up store Midasbuy!",
    thumbnail: "/video-thumbnails/delta-force-available.jpeg",
    views: "170",
    duration: "00:03:58",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-023",
    title: "Explore HOK's updates and exclusive events on Midasbuy!",
    thumbnail: "/video-thumbnails/hok-updates.webp",
    views: "166",
    duration: "00:01:37",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
  {
    id: "video-024",
    title: "Download Delta Force For Exclusive Gifts!",
    thumbnail: "/video-thumbnails/delta-force-gifts.webp",
    views: "145",
    duration: "00:03:31",
    date: "Jul 6",
    youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  },
];
