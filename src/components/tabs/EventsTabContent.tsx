import { useState } from "react";
import { useParams } from "react-router-dom";
import { ChevronDown, ChevronRight, Play, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useResponsive } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { allVideosData, type VideoTutorial } from "@/data/videoTutorials";
import { getTranslatedContent } from "@/data/descriptionFaqsTranslations";

const getYouTubeEmbedUrl = (url: string) => {
  const videoId = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/)([^&?/]+)/)?.[1];
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0`;
  }
  return url;
};

interface NewsItem {
  id: string;
  title: string;
  image: string;
  date: string;
  endsAt?: string;
}

const latestNews: NewsItem[] = [
  {
    id: "news-1",
    title: "Midasbuy × PUBGM Exclusive Carnival: Get Up to 1146 Extra UC!",
    image: "/video-thumbnails/topup-accumulatively.webp",
    date: "2026-09-01",
  },
  {
    id: "news-2",
    title: "Token Draw Prize Pool Updated! Brand-new rare items make a stunning debut—participate now!",
    image: "/video-thumbnails/vip-program.webp",
    date: "2026-07-30",
    endsAt: "2026-12-31",
  },
  {
    id: "news-3",
    title: "First recharge of the season gets free props.",
    image: "/video-thumbnails/march-special.webp",
    date: "2026-07-16",
  },
  {
    id: "news-4",
    title: "GET UP TO 40% BONUS UC and UP TO 10% DISCOUNT WHEN YOU PAY WITH MASTERCARD",
    image: "/video-thumbnails/christmas-2025.png",
    date: "2026-06-23",
    endsAt: "2027-02-28",
  },
];

const guides = [
  "Q: Where can I get PUBG MOBILE UC/ items?",
  "Q: How do I make purchases for PUBG MOBILE?",
  "Q: Where can I find my player information?",
  "Q: Where do I get my PUBG MOBILE UC after I purchase it?",
  "Q: Where do I collect my PUBG MOBILE Royale Pass Pack after I purchase it?",
  "Q: How to redeem codes for items on Midasbuy?",
  "Q: Why can't I get my products after making purchase?",
];

const VideoCard = ({ video, onPlay }: { video: VideoTutorial; onPlay: (url: string) => void }) => (
  <div className="group cursor-pointer w-full" onClick={() => onPlay(video.youtubeUrl)}>
    <div className="relative rounded-lg overflow-hidden aspect-video mb-2">
      <img
        src={video.thumbnail}
        alt={video.title}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
          <Play className="w-6 h-6 text-white fill-white" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-black/80 to-transparent" />
      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-medium">{video.views}</span>
      </div>
      <div className="absolute bottom-2 right-2 text-white text-xs font-medium">{video.duration}</div>
    </div>
    <h3 className="text-white font-medium line-clamp-2 mb-1 text-xs md:text-sm group-hover:text-blue-400 transition-colors">
      {video.title}
    </h3>
    <p className="text-gray-400 text-[10px] md:text-xs">{video.date}</p>
  </div>
);

const EventsTabContent = () => {
  const { t } = useTranslation();
  const { countryCode } = useParams<{ countryCode?: string }>();
  const { isMobile, isTablet } = useResponsive();
  const { toast } = useToast();
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showAllVideos, setShowAllVideos] = useState(false);
  const visibleVideos = showAllVideos ? allVideosData : allVideosData.slice(0, 10);

  const content = getTranslatedContent(countryCode || "us");
  const faqs = content.faqs || [];

  const handlePlayVideo = (youtubeUrl: string) => {
    if (!youtubeUrl || youtubeUrl.trim() === "") {
      toast({
        title: t("videosPage.videoComingSoon", "Video Coming Soon"),
        description: t("videosPage.videoNotAvailable", "This video is not available yet. Please check back later!"),
      });
      return;
    }
    setPlayingVideo(youtubeUrl);
  };

  const videoCols = isMobile ? "grid-cols-2" : isTablet ? "grid-cols-3" : "grid-cols-4";

  return (
    <div className="container mx-auto px-4 py-6">
      {/* LATEST NEWS */}
      <section className="mb-10">
        <h2 className="text-lg md:text-2xl font-bold text-white tracking-wide mb-4">
          {t("latestNews", "LATEST NEWS").toUpperCase()}
        </h2>
        <div className="grid grid-cols-2 gap-3 md:gap-5">
          {latestNews.map((item) => (
            <article
              key={item.id}
              className="bg-[#1a2138]/70 rounded-xl overflow-hidden hover:bg-[#1f2743] transition-colors"
            >
              <div className="relative aspect-[16/9]">
                <img src={item.image} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                {item.endsAt && (
                  <span className="absolute top-1.5 left-1.5 bg-[#0099FF] text-white text-[10px] md:text-xs font-medium px-1.5 py-0.5 rounded-md">
                    {t("eventsTab.endsIn", "Ends in")} {item.endsAt}
                  </span>
                )}
              </div>
              <div className="p-2.5 md:p-3">
                <h3 className="text-white text-xs md:text-sm font-medium line-clamp-2 mb-1.5">{item.title}</h3>
                <p className="text-gray-400 text-[10px] md:text-xs">Midasbuy · {item.date}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* VIDEO TUTORIALS */}
      <section className="mb-10">
        <h2 className="text-lg md:text-2xl font-bold text-white tracking-wide mb-4">
          {t("eventsTab.videoTutorials", "VIDEO TUTORIALS")}
        </h2>
        <div className={`grid ${videoCols} gap-3 md:gap-5`}>
          {visibleVideos.map((video) => (
            <VideoCard key={video.id} video={video} onPlay={handlePlayVideo} />
          ))}
        </div>
        {!showAllVideos && allVideosData.length > 10 && (
          <div className="flex justify-center mt-5">
            <button
              onClick={() => setShowAllVideos(true)}
              className="px-6 py-2 rounded-full border border-white/20 text-white text-xs md:text-sm font-medium hover:bg-white/10 transition-colors"
            >
              {t("eventsTab.more", "More")}
            </button>
          </div>
        )}
      </section>

      {/* GUIDES */}
      <section className="mb-10">
        <h2 className="text-lg md:text-2xl font-bold text-white tracking-wide mb-4">
          {t("eventsTab.guides", "GUIDES")}
        </h2>
        <div className="bg-[#1a2138]/70 rounded-xl divide-y divide-white/5">
          {guides.map((guide, index) => (
            <a
              key={index}
              href="/help-center"
              className="flex items-center gap-3 px-4 py-4 hover:bg-white/5 transition-colors"
            >
              <span className="w-2.5 h-2.5 rotate-45 bg-[#0099FF] flex-shrink-0" />
              <span className="text-white text-sm md:text-base flex-1">{guide}</span>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* FAQ */}
      {faqs.length > 0 && (
        <section>
          <h2 className="text-lg md:text-2xl font-bold text-white tracking-wide mb-4">
            {t("faqs", "FAQ")}
          </h2>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-[#1a2138]/70 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full flex items-start gap-3 px-4 py-4 text-left"
                >
                  <span className="w-2.5 h-2.5 mt-1.5 rotate-45 bg-[#0099FF] flex-shrink-0" />
                  <span className="text-white text-sm md:text-base flex-1">{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 flex-shrink-0 mt-1 transition-transform ${openFaq === index ? "rotate-180" : ""}`}
                  />
                </button>
                {openFaq === index && (
                  <p className="px-4 pb-4 pl-10 text-gray-300 text-sm leading-relaxed">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Video Player Modal */}
      {playingVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPlayingVideo(null)}
        >
          <button
            onClick={() => setPlayingVideo(null)}
            className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            aria-label="Close video"
          >
            <X className="w-6 h-6 text-white" />
          </button>
          <div className="relative w-full max-w-4xl aspect-video" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={getYouTubeEmbedUrl(playingVideo)}
              title="Midasbuy video"
              className="w-full h-full rounded-lg"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default EventsTabContent;
