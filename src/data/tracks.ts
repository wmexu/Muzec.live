export interface PlayableTrack {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  album: string;
  year?: string;
  durationSec: number;
  duration: string;
  /** Official 800x800 album cover directly from YouTube Music API */
  cover: string;
  lyricsProvider: string;
  codecTag: string;
}

/**
 * Curated full-length tracks verified directly against the live YouTube Music API (`WEB_REMIX`).
 * Audio streams in full length via `/api/ytm/stream?v=<videoId>` (zero 30s previews).
 * Live syllable/line synced lyrics load directly from YouLyPlus via `/api/lyrics`.
 */
export const SHOWCASE_TRACKS: PlayableTrack[] = [
  {
    id: "ytm-AxuTd9rwEHQ",
    videoId: "AxuTd9rwEHQ",
    title: "Everlong",
    artist: "Foo Fighters",
    album: "The Colour And The Shape",
    year: "1997",
    durationSec: 251,
    duration: "4:11",
    cover:
      "https://yt3.googleusercontent.com/SP6xIjtaVOa9HYznOKdH-Ay59tZ_JSxF_ecD5aNDzuvt0LXzD1u1kt1ZPuSfeCIv2nNwTKAGDGXCtrU=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
  {
    id: "ytm-A__cH65WRvE",
    videoId: "A__cH65WRvE",
    title: "Californication",
    artist: "Red Hot Chili Peppers",
    album: "Californication",
    year: "1999",
    durationSec: 330,
    duration: "5:30",
    cover:
      "https://yt3.googleusercontent.com/vEzFuxLILzCtIKEdZWOwSoIfXN3462-JcZ7AYXgV7i9n06NzazzUQOloJ7ghh2Weswt7OcJQH79BI9kePA=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
  {
    id: "ytm-JnRw8bXVbPI",
    videoId: "JnRw8bXVbPI",
    title: "Bitter Sweet Symphony",
    artist: "The Verve",
    album: "Urban Hymns",
    year: "1997",
    durationSec: 358,
    duration: "5:58",
    cover:
      "https://yt3.googleusercontent.com/o8FwEeFfmuLXHpKBUHcldm9joALAVwf35TT3xmVS8-X5B2bKE0o0Xd_YUqlVOXNQQLT6ie4J9X8Lck2Muw=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
  {
    id: "ytm-oolpPmuK2I8",
    videoId: "oolpPmuK2I8",
    title: "Come Together",
    artist: "The Beatles",
    album: "Abbey Road",
    year: "1969",
    durationSec: 260,
    duration: "4:20",
    cover:
      "https://yt3.googleusercontent.com/bmG1q9eu3ub2CtYcgArvzpiehqUpZGuLsOa_B0Bxkwxdfsk9r7nRzAQy1P5dTjqerODLxq3LycWGWW5m=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
  {
    id: "ytm-BLZWkjBXfN8",
    videoId: "BLZWkjBXfN8",
    title: "In the End",
    artist: "Linkin Park",
    album: "Hybrid Theory",
    year: "2000",
    durationSec: 217,
    duration: "3:37",
    cover:
      "https://yt3.googleusercontent.com/lkNJVMp3siDfSw_zVYj3tE6fQS7G6Gj2gzoxrIwS7K4TwqmL_uSBb9-PKACNLIP_7XLQib4tC5XwWbpD=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
  {
    id: "ytm-5oWyMakvQew",
    videoId: "5oWyMakvQew",
    title: "Dreams",
    artist: "Fleetwood Mac",
    album: "Rumours",
    year: "1977",
    durationSec: 258,
    duration: "4:18",
    cover:
      "https://yt3.googleusercontent.com/04-WDyeMjvBMA83dVvOcYNtY1PRRYTyjfVIKcbPAFW-VyArddajFZu8WQDIVAwJiR2EnpaC21Xz8_Ybt4g=w800-h800-l90-rj",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "YouTube Music · Full Track",
  },
];
