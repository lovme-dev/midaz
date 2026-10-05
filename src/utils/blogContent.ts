export interface BlogRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  published: boolean;
  created_at: string;
  updated_at: string;
  featured_image_url?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  tags?: string[] | null;
  country_code?: string | null;
  language?: string | null;
  word_count?: number | null;
  editorial_status?: string | null;
  sources?: unknown;
}

export const blogPath = (blog: Pick<BlogRecord, 'slug' | 'country_code'>) =>
  blog.country_code ? `/midasbuy/${blog.country_code}/blog/${blog.slug}` : `/blog/${blog.slug}`;

export const blogWordCount = (content: string, language = 'en'): number => {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/&[^;]+;/g, ' ');
  const Segmenter = (Intl as unknown as { Segmenter?: new (locale: string, options: { granularity: string }) => { segment(text: string): Iterable<{ isWordLike?: boolean }> } }).Segmenter;
  if (Segmenter) {
    return Array.from(new Segmenter(language, { granularity: 'word' }).segment(text)).filter(part => part.isWordLike).length;
  }
  return text.trim().split(/\s+/).filter(Boolean).length;
};

export const blogDirection = (language?: string | null) =>
  ['ar', 'ur', 'fa', 'he', 'ps', 'dv'].includes(language || '') ? 'rtl' : 'ltr';

export const blogLabels: Record<string, { back: string; contents: string; store: string; related: string; minutes: string }> = {
  en: { back: 'All guides', contents: 'In this guide', store: 'View current UC packages', related: 'Related guides', minutes: 'min read' },
  ru: { back: 'Все руководства', contents: 'В этом руководстве', store: 'Посмотреть пакеты UC', related: 'Другие руководства', minutes: 'мин чтения' },
  kk: { back: 'Барлық нұсқаулықтар', contents: 'Мазмұны', store: 'UC топтамаларын көру', related: 'Басқа нұсқаулықтар', minutes: 'мин оқу' },
  uz: { back: 'Barcha qoʻllanmalar', contents: 'Mundarija', store: 'UC paketlarini koʻrish', related: 'Boshqa qoʻllanmalar', minutes: 'daq. oʻqish' },
  ar: { back: 'جميع الأدلة', contents: 'محتويات الدليل', store: 'عرض باقات الشدات الحالية', related: 'أدلة ذات صلة', minutes: 'دقائق للقراءة' },
  ur: { back: 'تمام رہنما مضامین', contents: 'فہرست مضامین', store: 'موجودہ یو سی پیکیجز دیکھیں', related: 'متعلقہ مضامین', minutes: 'منٹ مطالعہ' },
};