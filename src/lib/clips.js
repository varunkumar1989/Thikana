// Free-licence stay clips from Pexels (pexels.com/license), streamed straight from Pexels.
// Each clip lists a light file first; the browser falls back to the next file if one is missing.
export const STAY_CLIPS = [
  { by: 'HUAHIN PILOT', label: 'Pool villa from above', src: ['https://videos.pexels.com/video-files/17230839/17230839-sd_960_540_30fps.mp4', 'https://videos.pexels.com/video-files/17230839/17230839-hd_1280_720_30fps.mp4', 'https://videos.pexels.com/video-files/17230839/17230839-hd_1920_1080_30fps.mp4'], light: true },
  { by: 'Emrul Kausar Emon', label: 'Tropical hotel pool', src: ['https://videos.pexels.com/video-files/34639660/14681680_2560_1440_30fps.mp4'] },
  { by: 'LayG Traveller', label: 'Poolside resort', src: ['https://videos.pexels.com/video-files/29382242/12656806_2560_1440_50fps.mp4'] },
  { by: 'Emrul Kausar Emon', label: 'Resort with palms', src: ['https://videos.pexels.com/video-files/34639664/14681663_2560_1440_30fps.mp4'] },
];
export const CLIP_CREDIT = `Videos: ${[...new Set(STAY_CLIPS.map((c) => c.by))].join(', ')} / Pexels`;

