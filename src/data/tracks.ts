export interface PlayableTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  duration: string;
  cover: string;
  previewUrl: string;
  fallbackAudioUrl: string;
  lyricsProvider: string;
  codecTag: string;
  lyricLines: string[];
  notes: string;
}

export const SHOWCASE_TRACKS: PlayableTrack[] = [
  {
    id: "sultans-of-swing",
    title: "Sultans of Swing",
    artist: "Dire Straits",
    album: "Dire Straits",
    year: "1978",
    duration: "5:48",
    cover: "/covers/sultans.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/fd/75/02/fd75026a-5301-dbb5-f65d-b4359f7fd83d/mzaf_51370362575177613.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "YouLyPlus · Syllable Sync",
    codecTag: "256k AAC / 160k Opus",
    lyricLines: [
      "You get a shiver in the dark",
      "It's raining in the park, but meantime",
      "South of the river you stop and you hold everything",
      "A band is blowing Dixie, double four time",
    ],
    notes:
      "Matched strictly to the studio master (never substituted with covers or live bootlegs) with syllable-accurate timing and zero-gap playback.",
  },
  {
    id: "let-it-happen",
    title: "Let It Happen",
    artist: "Tame Impala",
    album: "Currents",
    year: "2015",
    duration: "7:47",
    cover: "/covers/currents.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/77/68/1f/77681ffc-56e6-813c-e1bc-d94a9b5893c1/mzaf_570579359857462588.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "Apple TTML · Side-by-Side",
    codecTag: "256k AAC / 160k Opus",
    lyricLines: [
      "It's always around me, all this noise",
      "But not nearly as loud as the voice saying",
      "Let it happen, let it happen",
      "It's gonna feel so good",
    ],
    notes:
      "Rendered with native 120Hz smooth line glides and automatic bilingual translation aligned directly to the active system language.",
  },
  {
    id: "instant-crush",
    title: "Instant Crush",
    artist: "Daft Punk ft. Julian Casablancas",
    album: "Random Access Memories",
    year: "2013",
    duration: "5:37",
    cover: "/covers/ram.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/dc/1e/c2/dc1ec21b-96a0-470c-ee89-2b09346fa847/mzaf_7827098614541126525.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "YouLyPlus · Word Sync",
    codecTag: "256k AAC / 4K Video",
    lyricLines: [
      "I didn't want to be the one to forget",
      "I thought of everything I'd never regret",
      "A little time with you is all that I get",
      "That's all we need because it's all we can take",
    ],
    notes:
      "Switch from lossless-grade audio straight into the official 4K 60fps music video without restarting the track or losing your timestamp.",
  },
  {
    id: "self-control",
    title: "Self Control",
    artist: "Frank Ocean",
    album: "Blonde",
    year: "2016",
    duration: "4:09",
    cover: "/covers/blonde.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/67/d5/18/67d5185e-37e4-3e36-d345-0e8075de0407/mzaf_12338821043527808523.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "lrc.red · Apple TTML",
    codecTag: "256k AAC / Offline Ready",
    lyricLines: [
      "Poolside convo about your summer last night",
      "Keep a place for me, for me",
      "I'll sleep between y'all, it's nothing",
      "Keep a place for me",
    ],
    notes:
      "Cached offline alongside all available lyrics providers in a dedicated background queue — instant 0ms playback in airplane mode.",
  },
  {
    id: "blinding-lights",
    title: "Blinding Lights",
    artist: "The Weeknd",
    album: "After Hours",
    year: "2020",
    duration: "3:20",
    cover: "/covers/afterhours.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1d/44/0d/1d440dbc-9832-08e6-080d-aa1e1bacf40c/mzaf_3600642016947675074.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "YouLyPlus · 123ms Fetch",
    codecTag: "256k AAC / Discord RPC",
    lyricLines: [
      "I've been tryna call",
      "I've been on my own for long enough",
      "Maybe you can show me how to love, maybe",
      "I'm going through withdrawals",
    ],
    notes:
      "Broadcasts live track artwork, title, and synchronized timeline progress straight to Discord via the native Discord Social SDK.",
  },
  {
    id: "brothers-in-arms",
    title: "Brothers In Arms",
    artist: "Dire Straits",
    album: "Brothers In Arms",
    year: "1985",
    duration: "7:00",
    cover: "/covers/brothers.jpg",
    previewUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/22/e4/92/22e492ea-d19e-d154-d0e0-4fe4cc283996/mzaf_14466723799107475022.plus.aac.p.m4a",
    fallbackAudioUrl: "/audio/vintage_vuitton.mp3",
    lyricsProvider: "Colourful 3.0 · Offline AI",
    codecTag: "256k AAC / Smart Sync",
    lyricLines: [
      "These mist covered mountains are a home now for me",
      "But my home is the lowlands and always will be",
      "Someday you'll return to your valleys and your farms",
      "And you'll no longer burn to be brothers in arms",
    ],
    notes:
      "Perceptual play/pause volume curves (220ms fade-in, 180ms fade-out) keep quiet acoustic passages effortless on the ear.",
  },
];
