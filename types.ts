export type Film = {
  id: string;
  title: string;
  year?: string;
  description?: string;
  creator?: string;
  subjects: string[];
  poster: string;
  detailUrl: string;
  embedUrl: string;
  mp4Url: string;
  fileName: string;
  licenseUrl: string;
  rights: string;
  duration?: string;
};
export type ProgressRecord = { film: Film; seconds: number; duration: number; updatedAt: number };
