import type { PlatformKey } from '../lib/platforms';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolSection {
  heading: string;
  body: string[];
  points?: string[];
}

export interface ToolStep {
  title: string;
  body: string;
}

export interface ToolFeature {
  title: string;
  body: string;
}

export interface ToolContent {
  slug: string;
  name: string;
  platform?: PlatformKey;
  mode: 'download' | 'transcribe';
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  label: string;
  headline: string;
  headlineAccent: string;
  intro: string[];
  glance: string[];
  steps: ToolStep[];
  features: ToolFeature[];
  article: {
    title: string;
    intro: string;
    sections: ToolSection[];
  };
  faqs: ToolFaq[];
  related: string[];
  cardNote: string;
  dateModified?: string;
}

export const TOOLS: Record<string, ToolContent> = {
  'youtube-to-mp3': {
    slug: 'youtube-to-mp3',
    name: 'YouTube to MP3',
    platform: 'youtube',
    mode: 'download',
    metaTitle: 'YouTube to MP3 - Audio Downloader | Clipwell',
    metaDescription:
      'Convert a public YouTube video to MP3 or save the original audio track. Paste a link, choose Audio and download. No account, public links only.',
    eyebrow: 'YouTube to MP3',
    label: 'YouTube audio downloader',
    headline: 'Turn a public YouTube link into',
    headlineAccent: 'an audio file.',
    intro: [
      'Clipwell reads a public YouTube link, lists the formats the video actually exposes, and lets you save the audio track on its own. Choose the original audio stream when you want it untouched, or an MP3 conversion when the server can prepare one.',
      'There is no account and no browser extension. Paste a watch, youtu.be or Shorts link and the Audio tab keeps the result to sound only, without keeping the video file on your device.',
    ],
    glance: [
      'Public YouTube videos, Shorts and finished live replays',
      'Original audio in its native format',
      'MP3 conversion at 192 kbps when server-side conversion is available',
      'No account, cookies or browser extension needed from you',
      'Audio-only download without saving the video',
    ],
    steps: [
      {
        title: 'Copy the video link',
        body: 'Open the public YouTube video and use Share > Copy link. Standard watch links, youtu.be links and /shorts/ addresses are accepted. Playlists, channels, private videos and members-only posts do not identify a single public video and will be rejected.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell checks that the address is a YouTube media link before contacting the backend. If you paste a link from another platform, the page tells you which downloader handles it instead of failing silently.',
      },
      {
        title: 'Open the Audio tab and pick a format',
        body: 'After extraction, switch to Audio. Original audio downloads the untouched stream; MP3 audio appears when the backend can run the FFmpeg conversion. Choose one and start the download.',
      },
    ],
    features: [
      {
        title: 'Original audio first',
        body: 'The source audio stream is offered in its native format without re-encoding, so nothing is lost to an extra conversion step.',
      },
      {
        title: 'Real MP3 conversion',
        body: 'When the backend has FFmpeg available, an MP3 option is generated at 192 kbps. It is labelled as converted because that is exactly what happens.',
      },
      {
        title: 'Formats from the source',
        body: 'Only streams YouTube publishes for that video are listed. If the source has a single audio rendition, that is the only audio option you will see.',
      },
      {
        title: 'No sign-in needed',
        body: 'Clipwell never asks for Google credentials, cookies or an account. It works with public links only and says so when a video is gated.',
      },
    ],
    article: {
      title: 'What YouTube to MP3 actually means on Clipwell',
      intro:
        'A YouTube link carries several streams, not one. The audio you get depends on what YouTube publishes for that video and whether the server can convert it to MP3.',
      sections: [
        {
          heading: 'Original audio vs. MP3',
          body: [
            'The Original audio option downloads the best audio-only stream YouTube exposes for the video. Depending on the source, that may be M4A, Opus or WebM. Nothing is re-encoded, which makes it the highest-fidelity choice if your player or editor supports the format.',
            'The MP3 option is a real conversion performed with FFmpeg at 192 kbps. It is convenient for players and editors that expect MP3, but it is still a re-encode. Pick it when compatibility matters more than keeping the native stream.',
          ],
        },
        {
          heading: 'Why some videos have no audio option',
          body: [
            'Audio options come from the public formats YouTube returns. A video that is private, region-restricted, age-gated, members-only or still live may not expose a usable audio stream. In that case Clipwell reports the problem instead of producing a broken file.',
            'Shorts and finished live replays behave like normal videos when YouTube publishes a completed stream for them. Playlists do not: paste the link to the individual video.',
          ],
        },
        {
          heading: 'Rights and limits',
          body: [
            'Downloading audio from a video you own, created or have permission to use is the intended use. Public visibility does not make a song or a voice recording royalty-free. Music rights, performer rights and YouTube terms still apply when you reuse the file.',
            'Clipwell is not a YouTube Music client and does not sign in. It works only with public video links that play without an account.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I convert a YouTube video to MP3?',
        answer:
          'Copy the public video link, paste it into the field above and press Download. Once the formats load, open the Audio tab, choose MP3 audio when it is offered (or Original audio otherwise) and start the download. The MP3 option appears when server-side FFmpeg conversion is available.',
      },
      {
        question: 'Is the original audio better than MP3?',
        answer:
          'Original audio is the untouched stream YouTube exposes, so it avoids re-encoding. MP3 is converted at 192 kbps for compatibility with players and editors that expect an MP3 file. Both come from the same source audio.',
      },
      {
        question: 'Does it work with YouTube Shorts?',
        answer:
          'Yes, when the Short is public and YouTube exposes an audio stream for it. Paste the Shorts link the same way as a watch link and open the Audio tab after extraction.',
      },
      {
        question: 'Can I download audio from private or age-restricted videos?',
        answer:
          'No. Private, members-only, age-restricted and login-gated videos are outside what Clipwell can access. Clipwell does not ask you for Google credentials or cookies and does not attempt to bypass restrictions. A self-hosted operator may optionally configure a server-side cookies file, but that is not something you provide.',
      },
      {
        question: 'Is downloading YouTube audio legal?',
        answer:
          'It depends on the video and how you use the file. Save your own videos or media you have permission to use. Public visibility does not grant reuse rights, so do not redistribute music or someone else is recording without a licence or a valid legal exception.',
      },
    ],
    related: ['youtube-shorts-downloader', 'youtube-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Save the original audio track or convert a public YouTube video to MP3.',
  },

  'tiktok-to-mp3': {
    slug: 'tiktok-to-mp3',
    name: 'TikTok to MP3',
    platform: 'tiktok',
    mode: 'download',
    metaTitle: 'TikTok to MP3 - Sound & Audio Downloader | Clipwell',
    metaDescription:
      'Save the audio from a public TikTok video as an original audio file or MP3. Paste a TikTok link, choose Audio and download. Public links only.',
    eyebrow: 'TikTok to MP3',
    label: 'TikTok audio downloader',
    headline: 'Keep the sound from a public TikTok',
    headlineAccent: 'as an audio file.',
    intro: [
      'Clipwell takes a public TikTok link, reads the media TikTok exposes, and offers an audio-only option when a usable sound stream is available. You can keep the original audio or choose an MP3 conversion when the server can prepare one.',
      'Short share links work the same way as full creator/video addresses. No account is needed, and Clipwell does not remove watermarks or sign in to private posts.',
    ],
    glance: [
      'Public TikTok videos and short share links',
      'Original audio in its native format when TikTok exposes it',
      'MP3 conversion when server-side conversion is available',
      'No account, cookies or watermark removal',
      'Music licensing still applies to any saved sound',
    ],
    steps: [
      {
        title: 'Copy the TikTok post link',
        body: 'Open the public video in TikTok and choose Share > Copy link, or copy the address from a browser. Full creator/video URLs and short vm.tiktok.com or /t/ share links are handled. Profile pages, hashtag pages and photo slideshows are not single video posts.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell checks that the address is a TikTok media link before contacting the backend. Short share links are followed to the public post automatically.',
      },
      {
        title: 'Open the Audio tab and pick a format',
        body: 'Once the post is extracted, switch to Audio. Choose Original audio for the native stream, or MP3 audio when conversion is available, then start the download.',
      },
    ],
    features: [
      {
        title: 'Audio-only options',
        body: 'When TikTok exposes a usable audio stream, Clipwell lists it separately so you do not have to save the video to get the sound.',
      },
      {
        title: 'Honest format labels',
        body: 'Original audio and MP3 audio are shown as different options because they are different files. The page never pretends a converted MP3 is the platform source.',
      },
      {
        title: 'Short share links supported',
        body: 'Common vm.tiktok.com and /t/ share links are resolved to the public post, so copying from the app is enough.',
      },
      {
        title: 'Public links only',
        body: 'Private videos, friends-only posts and login walls are not supported. Clipwell does not accept cookies or credentials.',
      },
    ],
    article: {
      title: 'TikTok sounds, audio streams and what the downloader can return',
      intro:
        'TikTok is built around music and short sounds, but the file you get still depends on what the platform exposes for that specific public post.',
      sections: [
        {
          heading: 'Where TikTok audio comes from',
          body: [
            'For most public videos, TikTok serves a video stream that carries the sound. When a separate audio rendition is available, Clipwell offers it as Original audio in its native format. If server-side FFmpeg is available, it can also prepare an MP3 conversion.',
            'Not every post exposes the same options. A video with only a combined stream may still produce an audio-only export, but the list always reflects the source rather than a fixed menu.',
          ],
        },
        {
          heading: 'What Clipwell does not do',
          body: [
            'Clipwell does not remove the TikTok watermark, does not download photo slideshows as video and does not access private or friends-only posts. It also cannot sign in to a TikTok account.',
            'Some links copied in the app are share links that expire or lead to a login wall. If a share link no longer resolves to a public post, copy a fresh link from the post itself.',
          ],
        },
        {
          heading: 'Reusing a saved sound',
          body: [
            'A TikTok video often uses a licensed music track or another creator is sound. Being able to save the audio does not make it royalty-free or safe to upload elsewhere. Check the licence and TikTok terms before reusing it.',
            'Save your own videos or audio you have permission to use. Public visibility does not grant reuse rights.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I save TikTok audio as MP3?',
        answer:
          'Copy the public TikTok post link, paste it above and press Download. After extraction, open the Audio tab and choose MP3 audio when it is offered, or Original audio otherwise, then start the download.',
      },
      {
        question: 'Why is there only an Original audio option sometimes?',
        answer:
          'The MP3 option is generated by server-side conversion with FFmpeg. If that conversion is not available for a request, Clipwell still offers the original audio stream TikTok exposes rather than inventing a format.',
      },
      {
        question: 'Can I download the sound from a private TikTok?',
        answer:
          'No. Private videos, friends-only posts and login-gated content are not supported. Clipwell does not accept TikTok cookies or credentials.',
      },
      {
        question: 'Does Clipwell remove the TikTok watermark?',
        answer:
          'No. Clipwell does not offer watermark removal or promise an unwatermarked file. It returns the public media as TikTok serves it, and removing attribution can raise copyright and platform-terms issues.',
      },
      {
        question: 'Can I reuse a TikTok sound in my own video?',
        answer:
          'Only if you have the right to use it. Many TikTok sounds contain licensed music or another creator is audio. Saving the file does not grant a licence, so check the rights and TikTok terms first.',
      },
    ],
    related: ['youtube-to-mp3', 'tiktok-transcript-generator', 'instagram-audio-downloader'],
    cardNote: 'Save the sound from a public TikTok video as original audio or MP3.',
  },

  'youtube-shorts-downloader': {
    slug: 'youtube-shorts-downloader',
    name: 'YouTube Shorts Downloader',
    platform: 'youtube',
    mode: 'download',
    metaTitle: 'YouTube Shorts Downloader | Clipwell',
    metaDescription:
      'Download public YouTube Shorts in the resolutions YouTube exposes. Paste a Shorts link, choose a format and save. No login, public links only.',
    eyebrow: 'YouTube Shorts downloader',
    label: 'Shorts downloader',
    headline: 'Save public YouTube Shorts',
    headlineAccent: 'in the formats they expose.',
    intro: [
      'Paste a public YouTube Shorts link and Clipwell reads the available video, audio and caption options from YouTube. You can save the Short as an MP4 in the resolutions the platform actually provides, without installing an extension.',
      'Shorts, standard videos and finished live replays share the same extractor. If a Short only has a single rendition, the results panel shows that instead of offering labels the source does not support.',
    ],
    glance: [
      'Public YouTube Shorts links',
      'MP4 downloads in the resolutions YouTube provides',
      'Audio and caption options when the Short exposes them',
      'No account, browser extension or cookies needed from you',
      'Links from other platforms are redirected to the right tool',
    ],
    steps: [
      {
        title: 'Copy the Shorts link',
        body: 'Open the public Short in the YouTube app or on the web and choose Share > Copy link. Links take the form youtube.com/shorts/ followed by a short code. A channel page or the Shorts shelf as a whole is not a single video link.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell validates the YouTube address before contacting the backend. You can also paste the full link with extra parameters; the video identifier is extracted from it.',
      },
      {
        title: 'Pick a real format and save',
        body: 'The results panel lists only the streams YouTube returned for that Short. Choose a video quality, or an audio option when you only need sound, then start the download.',
      },
    ],
    features: [
      {
        title: 'Shorts links handled directly',
        body: 'A youtube.com/shorts/ address is recognised as a YouTube video link without any manual conversion to a watch URL.',
      },
      {
        title: 'Real resolutions only',
        body: 'The download menu is built from the actual streams YouTube exposes. Clipwell does not upscale a smaller source or invent a 4K option.',
      },
      {
        title: 'Audio and captions when available',
        body: 'If the Short has a usable audio stream or caption track, those show up as separate options in the results panel.',
      },
      {
        title: 'No extension needed',
        body: 'Everything happens on this page with a public link. No Google sign-in, cookies or third-party extension is needed from you.',
      },
    ],
    article: {
      title: 'Shorts are short videos with the same rules as the rest of YouTube',
      intro:
        'A Shorts link looks different from a watch link, but behind the scenes it points at a finished video with its own streams. That makes downloading one mostly a question of copying the right link.',
      sections: [
        {
          heading: 'What counts as a Shorts link',
          body: [
            'The standard form is youtube.com/shorts/<id>. The same video may also open under a watch URL if you share it differently. Either form works as long as it points to one public Short.',
            'Channel-level Shorts tabs and playlists do not identify a single video. Open the Short you want first, then copy its link from the share menu.',
          ],
        },
        {
          heading: 'Formats, audio and captions',
          body: [
            'Shorts are often published in vertical resolutions and can have a single rendition or a few. Clipwell lists whatever YouTube returns for that video, including the file size estimate when supplied.',
            'For sound-only use, switch to the Audio tab after extraction. If the Short uses another creator is music or a licensed track, the same rights limits apply as for any other video on the platform.',
          ],
        },
        {
          heading: 'Public links and permissions',
          body: [
            'Private, members-only, age-restricted and still-live Shorts are not supported. Clipwell does not sign in or accept cookies.',
            'Save your own Shorts or videos you have permission to use. Public visibility does not grant reuse rights for someone else is footage or music.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download a YouTube Short?',
        answer:
          'Open the public Short, tap Share > Copy link, paste the link above and press Download. Once the formats are listed, pick the video quality you want and save the file. No extension or account is needed.',
      },
      {
        question: 'Can I download Shorts in 1080p or 4K?',
        answer:
          'Only if YouTube exposes a 1080p or higher stream for that Short. Many Shorts are uploaded or served in vertical resolutions like 720p or 1080x1920. Clipwell lists the actual options rather than offering a quality label the source does not have.',
      },
      {
        question: 'Do Shorts downloads include audio?',
        answer:
          'Yes, when the Short has an audio stream, which is the normal case. An audio-only option also appears in the Audio tab when YouTube exposes a usable audio stream.',
      },
      {
        question: 'Can I download a whole Shorts shelf or channel?',
        answer:
          'No. Clipwell works on one public video link at a time. Open the individual Short, copy its link and download it on its own.',
      },
      {
        question: 'Are private or members-only Shorts supported?',
        answer:
          'No. Private, members-only, age-restricted and login-gated content is outside the public scope of the tool. Clipwell does not ask you for Google credentials or cookies. A self-hosted operator may optionally configure a server-side cookies file, but that is not something you provide.',
      },
    ],
    related: ['youtube-to-mp3', 'youtube-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Download public YouTube Shorts in the available resolutions.',
  },

  'instagram-reels-downloader': {
    slug: 'instagram-reels-downloader',
    name: 'Instagram Reels Downloader',
    platform: 'instagram',
    mode: 'download',
    metaTitle: 'Instagram Reels Downloader | Clipwell',
    metaDescription:
      'Download public Instagram Reels in the quality Instagram exposes. Paste a Reel or share link, pick a format and save. No login required.',
    eyebrow: 'Instagram Reels downloader',
    label: 'Reels downloader',
    headline: 'Save public Instagram Reels',
    headlineAccent: 'without signing in.',
    intro: [
      'Clipwell takes a public Instagram Reel, feed video or IGTV link and reads the formats Instagram exposes. You can download the video in the quality the platform serves, without an account, cookies or a browser extension.',
      'Both direct post links and the newer instagram.com/share/ links can be pasted as they are. Clipwell follows the share link to the public post and reports what is actually available.',
    ],
    glance: [
      'Public Instagram Reels, feed videos and IGTV',
      'MP4 downloads in the quality Instagram exposes',
      'Caption tracks when the Reel provides a subtitle file',
      'Share links followed to the public post',
      'No login, cookies or watermark removal',
    ],
    steps: [
      {
        title: 'Copy the Reel link',
        body: 'Open the public Reel, tap the three-dot menu and choose Copy link. Reel URLs usually look like instagram.com/reel/ followed by a short code. App share links (instagram.com/share/...) also work and are resolved for you. Profile, story and highlight links are not single public videos.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell confirms the link is an Instagram media address before contacting the backend. If you paste a link from another platform, you get a suggestion for the matching downloader.',
      },
      {
        title: 'Pick a format and save',
        body: 'The results panel lists the streams Instagram returned for that post. Choose the available quality, or an audio option when one is exposed, then start the download.',
      },
    ],
    features: [
      {
        title: 'Reels, feed videos and IGTV in one place',
        body: 'The extractor follows the post type instead of asking you to pick a separate mode. A public Reel and a longer feed video use the same input.',
      },
      {
        title: 'Share links resolved',
        body: 'If the Instagram app gave you an instagram.com/share/ address, paste it as-is. Clipwell follows the redirect to the post. If the share link has expired, copy the link from the post directly.',
      },
      {
        title: 'Captions when Instagram offers them',
        body: 'Video captions can be loaded as readable text and exported as SRT or TXT when the Reel exposes a subtitle track. The post description can be copied separately.',
      },
      {
        title: 'Audio options when available',
        body: 'If the Reel has a usable audio stream, Clipwell can offer an audio-only download alongside the video options.',
      },
    ],
    article: {
      title: 'Reels links, quality and captions: what to expect',
      intro:
        'Most failed Instagram downloads start with the wrong link. Instagram has profile, post, story and share URLs, and only some of them identify one public video.',
      sections: [
        {
          heading: 'Which Instagram link to copy',
          body: [
            'A public Reel address includes a short post code after /reel/, /reels/ or /p/. Feed videos may use /p/ or /tv/. The Copy link action in the app is the most reliable way to get the right address.',
            'A profile link does not say which video you mean, and a story may only be visible to a signed-in viewer. Clipwell works on one public post at a time, so open the Reel itself before copying.',
          ],
        },
        {
          heading: 'Why a Reel may have only one quality',
          body: [
            'Instagram controls which renditions it publishes for each post. Some Reels are served in a single resolution and others expose a few. Clipwell reads the public formats and builds the menu from those entries.',
            'It does not upscale a 720p source or relabel a re-encoded stream as original. For many Reels, one honest MP4 is the correct result.',
          ],
        },
        {
          heading: 'Captions are not the post caption',
          body: [
            'The post caption is the text the creator wrote under the Reel. Video captions are timed subtitles attached to the video. Clipwell keeps them separate so you can copy the description without confusing it with a transcript.',
            'Instagram does not provide captions for every Reel, so the caption panel stays empty when no track exists rather than inventing text.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download an Instagram Reel?',
        answer:
          'Open the public Reel, tap the three-dot menu and choose Copy link. Paste that link above and press Download. When the formats load, pick the available quality and save the file. No Instagram login is required.',
      },
      {
        question: 'Can I download Reels without logging in?',
        answer:
          'Yes. Clipwell does not ask for an Instagram account, and the Reel itself must be public. Private accounts, close friends posts, stories and login-only Reels are not supported.',
      },
      {
        question: 'Can I download an Instagram Reel with captions?',
        answer:
          'You can always copy the post description when it is public. If Instagram exposes timed subtitle tracks for the Reel, Clipwell can load them and export SRT or plain text. Captions are not available on every post.',
      },
      {
        question: 'Why is the Reel quality lower than expected?',
        answer:
          'Instagram decides which renditions to publish for each post. Clipwell lists those renditions as they are and does not upscale or fabricate a higher resolution.',
      },
      {
        question: 'Does Clipwell remove the Instagram watermark?',
        answer:
          'No. Clipwell downloads the public video as Instagram serves it. It does not strip attribution or offer watermark removal.',
      },
    ],
    related: ['instagram-audio-downloader', 'instagram-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Download public Instagram Reels without logging in.',
  },

  'youtube-transcript-generator': {
    slug: 'youtube-transcript-generator',
    name: 'YouTube Transcript Generator',
    platform: 'youtube',
    mode: 'transcribe',
    metaTitle: 'YouTube Transcript Generator | Clipwell',
    metaDescription:
      'Get a timestamped transcript from a public YouTube video. Load creator captions or transcribe with Whisper, then export SRT, VTT or TXT.',
    eyebrow: 'YouTube transcript generator',
    label: 'Transcript generator',
    headline: 'Turn a public YouTube video into',
    headlineAccent: 'a timestamped transcript.',
    intro: [
      'Paste a public YouTube link and Clipwell returns the words with timestamps. If the creator published timed captions, load them in one click; if not, transcribe the audio with Whisper on the server.',
      'This page is built for text only. No video file is prepared, so you can work through a long video or finished replay without waiting for a full download.',
    ],
    glance: [
      'Public YouTube videos, Shorts and finished replays',
      'Creator captions loaded when published',
      'Local Whisper transcription as a fallback',
      'Timestamped segments with SRT, VTT and TXT export',
      'Text only — no video download on this page',
    ],
    steps: [
      {
        title: 'Paste the YouTube video link',
        body: 'Use a standard watch link, youtu.be link or Shorts address that points to a finished public video. Live broadcasts and private or members-only videos are not supported.',
      },
      {
        title: 'Use captions or transcribe the audio',
        body: 'If YouTube exposes timed captions for the video, they are loaded directly with their published timings. Otherwise Clipwell downloads only the audio and runs Whisper to build timestamped segments.',
      },
      {
        title: 'Review and export',
        body: 'Read the transcript with timestamps, copy the plain text for notes or summaries, or download it as SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Creator captions first',
        body: 'When the video has published timed captions, Clipwell uses them directly and keeps the original timings.',
      },
      {
        title: 'Whisper fallback',
        body: 'No captions? Whisper transcribes the audio on the server without a paid API or a separate account.',
      },
      {
        title: 'Timestamps kept',
        body: 'Every segment keeps its start and end time so the text can be matched back to the video.',
      },
      {
        title: 'SRT, VTT and TXT',
        body: 'Export subtitles for an editor or plain text for notes, search and summaries in one click.',
      },
    ],
    article: {
      title: 'Getting a YouTube transcript: captions, Whisper and accuracy',
      intro:
        'There are two ways to turn a YouTube video into text: use the captions the creator or YouTube published, or generate a transcript from the audio. Clipwell tries the first and falls back to the second.',
      sections: [
        {
          heading: 'Published captions vs. generated transcripts',
          body: [
            'Timed captions are attached to the video as a separate track. When they exist, they usually preserve the creator is punctuation and timing, so they are the fastest and often the most accurate option.',
            'Many videos have no caption track at all. In that case Clipwell extracts the audio and runs Whisper locally on the server to produce timestamped segments.',
          ],
        },
        {
          heading: 'What Whisper handles well, and where it slips',
          body: [
            'Whisper is strong on clear speech, but names, numbers, accents, technical jargon and overlapping speakers can be wrong. Music lyrics and background noise make errors more likely.',
            'Treat a generated transcript as a careful draft. Review anything you plan to quote, publish or use as an accessibility transcript.',
          ],
        },
        {
          heading: 'Privacy and retention',
          body: [
            'Clipwell does not build a transcript library. Transcripts are held temporarily and expire automatically, and the extracted audio is not kept after the job finishes.',
            'No Google sign-in is involved and no YouTube cookies are asked from you. The page only reads public video metadata and captions. A self-hosted operator may optionally configure a server-side cookies file, but that is not something you provide.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from a YouTube video?',
        answer:
          'Copy the public video link, paste it above and press Transcribe. Clipwell loads the published captions when they exist or transcribes the audio with Whisper otherwise. The result is shown with timestamps and can be copied or exported.',
      },
      {
        question: 'Is the YouTube transcript generator free?',
        answer:
          'Yes. No account or payment is required. Long videos take proportionally longer to transcribe on the server, and only one transcription runs at a time to keep the service responsive.',
      },
      {
        question: 'Can I download the transcript as SRT or VTT?',
        answer:
          'Yes. Transcripts can be exported as SRT, VTT or plain TXT. SRT and VTT include the timestamps, while TXT gives you clean text for notes or summaries.',
      },
      {
        question: 'Why is the transcript missing words or getting names wrong?',
        answer:
          'Generated transcripts rely on speech recognition, so names, numbers, accents, music and overlapping speakers can be misheard. Published creator captions are usually more accurate when they exist. Review the text before quoting it.',
      },
      {
        question: 'Does it work with YouTube Shorts?',
        answer:
          'Yes, for public finished Shorts. Short speech clips may have no caption track, in which case Whisper transcribes the audio instead.',
      },
      {
        question: 'Are my transcripts stored?',
        answer:
          'No. Transcripts are held in temporary memory and expire automatically. Clipwell does not keep a transcript library or retain the audio after the job finishes.',
      },
    ],
    related: ['video-to-text', 'youtube-to-mp3', 'tiktok-transcript-generator'],
    cardNote: 'Generate a timestamped transcript from a public YouTube video.',
  },

  'video-to-text': {
    slug: 'video-to-text',
    name: 'Video to Text',
    mode: 'transcribe',
    metaTitle: 'Video to Text - Free Video Transcription | Clipwell',
    metaDescription:
      'Convert a public video or audio link into text with timestamps. Load creator captions or transcribe with Whisper and export SRT, VTT or TXT.',
    eyebrow: 'Video to text',
    label: 'Video transcription',
    headline: 'Turn a public video into',
    headlineAccent: 'text you can use.',
    intro: [
      'Paste a public video link from YouTube, TikTok, Instagram, Facebook, Twitch, Kick or X and Clipwell turns it into timestamped text. Creator captions are used when they exist; otherwise Whisper transcribes the audio on the server.',
      'It is a text-first workflow: no video file is prepared, and the transcript can be copied as plain text or exported as SRT, VTT or TXT for notes, subtitles or summaries.',
    ],
    glance: [
      'Public videos from seven supported platforms',
      'Creator captions when the platform publishes them',
      'Whisper transcription for videos without captions',
      'Timestamped text with SRT, VTT and TXT export',
      'Text-only page — no video download',
    ],
    steps: [
      {
        title: 'Paste a public video link',
        body: 'Use a finished public video, VOD, reel or clip from any supported platform. Live broadcasts, private posts and login-gated media are not supported.',
      },
      {
        title: 'Load captions or transcribe the audio',
        body: 'If the platform exposes timed captions, Clipwell loads them directly. Otherwise it downloads only the audio needed and runs Whisper to build timestamped segments.',
      },
      {
        title: 'Copy or export the text',
        body: 'Read the transcript with timestamps, copy the plain text into your notes or download the result as SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Works across platforms',
        body: 'The same flow handles YouTube, TikTok, Instagram, Facebook, Twitch, Kick and X links without separate tools.',
      },
      {
        title: 'Captions before transcription',
        body: 'Published timed captions are preferred because they are faster and usually closer to what the creator intended.',
      },
      {
        title: 'Useful exports',
        body: 'Plain text for notes and summaries, SRT or VTT when you need timed subtitle files.',
      },
      {
        title: 'No paid transcript API',
        body: 'Whisper runs on the server when captions are missing. There is no account and no third-party transcription service in the loop.',
      },
    ],
    article: {
      title: 'Video to text, without uploading a file',
      intro:
        'Turning a video into text used to mean uploading a large file to a transcription service. Clipwell works from the public link instead, which is faster for long videos and avoids preparing a download.',
      sections: [
        {
          heading: 'What video-to-text is useful for',
          body: [
            'A timestamped transcript is handy for personal notes, quoting a talk, searching a long stream, drafting a summary or building subtitles. Because the output keeps start and end times, you can jump back to the exact moment behind any line.',
            'It is not a translation tool and it does not create a visual description of the video. It only converts speech or existing captions into text.',
          ],
        },
        {
          heading: 'Captions vs. speech recognition',
          body: [
            'When a platform publishes timed captions, Clipwell loads them directly. They are usually more accurate for names and punctuation because a human or the platform prepared them.',
            'When no caption track exists, Whisper transcribes the audio. It handles clear speech well but can mishear accents, names, numbers, music and overlapping speakers. Treat the result as a draft before publishing it.',
          ],
        },
        {
          heading: 'What happens to your link and audio',
          body: [
            'Clipwell reads public metadata for the link, then either loads the caption track or extracts only the audio required for transcription. The finished video is not offered on this page.',
            'Transcripts are held temporarily and expire automatically. The audio is not kept after the job finishes and no transcript library is built.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I convert a video to text?',
        answer:
          'Copy the link to a public video, paste it above and press Transcribe. Clipwell loads published captions when available or transcribes the audio with Whisper otherwise, then shows the timestamped text ready to copy or export.',
      },
      {
        question: 'Which platforms are supported?',
        answer:
          'YouTube, TikTok, Instagram, Facebook, Twitch, Kick and X. The link must point at a finished public video, VOD, reel or clip. Live broadcasts are not supported.',
      },
      {
        question: 'Is video transcription free?',
        answer:
          'Yes. There is no account or payment. Long videos take proportionally longer to transcribe, and only one transcription runs at a time to keep the server responsive.',
      },
      {
        question: 'Can I get timestamps and subtitle files?',
        answer:
          'Yes. Every transcript keeps timestamped segments and can be exported as SRT, VTT or plain TXT. SRT and VTT are useful for editors and subtitle tools, while TXT is convenient for notes and summaries.',
      },
      {
        question: 'Can I transcribe a live stream?',
        answer:
          'No. A live broadcast has no finished audio or caption file to process. Wait for the replay or VOD and use that link instead.',
      },
      {
        question: 'How accurate is the transcript?',
        answer:
          'Published creator captions are usually the most accurate. Whisper is strong on clear speech but can get names, numbers, accents and overlapping speakers wrong. Review anything you plan to quote or publish.',
      },
    ],
    related: [
      'youtube-transcript-generator',
      'instagram-transcript-generator',
      'tiktok-transcript-generator',
      'twitter-transcript-generator',
    ],
    cardNote: 'Convert a public video link into a timestamped text transcript.',
  },

  'instagram-audio-downloader': {
    slug: 'instagram-audio-downloader',
    name: 'Instagram Audio Downloader',
    platform: 'instagram',
    mode: 'download',
    metaTitle: 'Instagram Audio Downloader - Reel Sound | Clipwell',
    metaDescription:
      'Save audio from a public Instagram Reel or video when Instagram exposes an audio stream. Original audio or MP3 when available. No login required.',
    eyebrow: 'Instagram audio downloader',
    label: 'Instagram audio downloader',
    headline: 'Pull the sound out of a public',
    headlineAccent: 'Instagram Reel.',
    intro: [
      'Clipwell reads a public Instagram Reel, feed video or IGTV post and lists the streams Instagram actually exposes. When the post has a usable audio-only stream, the Audio tab offers it on its own — the original track, or an MP3 conversion when the server can prepare one — without keeping the video file.',
      'Paste the post link, open Audio once the formats load and pick what is listed. If Instagram only serves a combined video-and-audio stream for that post, no audio-only option appears, and Clipwell says so instead of handing you a renamed video.',
    ],
    glance: [
      'Public Instagram Reels, feed videos and IGTV',
      'Audio-only option when Instagram exposes an audio stream',
      'Original audio in its native format, plus MP3 when server conversion is available',
      'No login, cookies or browser extension',
      'Post description can still be copied for context',
    ],
    steps: [
      {
        title: 'Copy the post link',
        body: 'Open the public Reel or video, tap the three-dot menu and choose Copy link. Reel links use instagram.com/reel/, feed videos may use /p/ or /tv/, and app share links (instagram.com/share/...) are followed automatically. Profiles and stories are not single public videos.',
      },
      {
        title: 'Paste it into the field above',
        body: 'Clipwell checks that the address is an Instagram media link before contacting the backend. If the link belongs to another platform, you get a button to the matching downloader with the link carried across.',
      },
      {
        title: 'Open the Audio tab and save',
        body: 'After extraction, switch to Audio. Choose Original audio to keep the source track untouched, or MP3 audio when a converted file is offered. If the post exposes only combined video, the Audio tab has nothing to offer — you can save the video with its sound or transcribe it instead.',
      },
    ],
    features: [
      {
        title: 'Audio only when it exists',
        body: 'The Audio tab is filled from the streams Instagram returns. Clipwell does not split or invent an audio export when the source has no separate audio stream.',
      },
      {
        title: 'Original track, not a re-encode',
        body: 'When an audio-only stream is exposed, Original audio downloads it in its native format with no extra conversion step.',
      },
      {
        title: 'MP3 when the server can convert',
        body: 'If FFmpeg is available on the server and the native audio is not already MP3, a 192 kbps MP3 option is added and labelled as converted.',
      },
      {
        title: 'No sign-in required',
        body: 'Clipwell never asks for an Instagram account, cookies or a session. Private accounts, close friends posts and stories stay out of reach by design.',
      },
    ],
    article: {
      title: 'Downloading Instagram audio: what the Audio tab can and cannot give you',
      intro:
        'Not every Reel separates its sound from the picture, so it helps to know what happens when you ask for audio only.',
      sections: [
        {
          heading: 'Where an Instagram audio option comes from',
          body: [
            'Instagram decides which renditions to publish for each post. Some posts expose an audio-only stream; many serve a single combined video that already contains the sound. Clipwell builds the Audio tab from what is actually returned, so the option appears only when an audio-only stream is present.',
            'If the Audio tab is empty for a Reel, that is not an error. It means Instagram did not publish an audio-only rendition for that post. You can still save the video with its sound, or use the Instagram transcript tool to turn the audio into text.',
          ],
        },
        {
          heading: 'Original audio and MP3',
          body: [
            'Original audio keeps the native stream untouched, which is the best choice for fidelity and for editing in a tool that accepts formats like M4A or Opus. MP3 audio is a real conversion performed with FFmpeg at 192 kbps and offered as a separate option when server-side conversion is available.',
            'Both options are labelled clearly, so a converted file is never presented as the exact platform source.',
          ],
        },
        {
          heading: 'Music rights still apply',
          body: [
            'Reels frequently use licensed music or another creator’s audio. Saving an audio file does not give you the rights to reuse it in your own video or upload it elsewhere. Check the licence and Instagram’s terms first, and only download audio you own or have permission to use.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download audio from an Instagram Reel?',
        answer:
          'Copy the public Reel link, paste it above and press Download. Once the post is extracted, open the Audio tab. If Instagram exposed an audio-only stream, choose Original audio or MP3 audio (when offered) and start the download. If the tab is empty, that post did not expose a separate audio stream.',
      },
      {
        question: 'Why is there no Audio option for my Reel?',
        answer:
          'Many Instagram posts are published as a single combined video with the sound already inside it. Clipwell lists only audio-only options that the platform actually exposes, so no audio option appears when there is no separate audio stream to save.',
      },
      {
        question: 'Is original audio better than MP3?',
        answer:
          'Original audio is the untouched stream and avoids re-encoding. MP3 is a 192 kbps conversion for players and editors that expect MP3. Pick original when your tools support the native format; pick MP3 when compatibility matters more.',
      },
      {
        question: 'Can I download audio from a private Instagram account?',
        answer:
          'No. Private accounts, close friends posts, stories and login-only videos are not supported. Clipwell does not accept Instagram credentials or cookies.',
      },
      {
        question: 'Can I reuse the audio from an Instagram Reel?',
        answer:
          'Only if you have the right to do so. Many Reels contain licensed music or someone else’s voice. Downloading the file does not grant a licence, so check the rights and Instagram’s terms before reusing it.',
      },
    ],
    related: ['instagram-reels-downloader', 'instagram-transcript-generator', 'tiktok-to-mp3'],
    cardNote: 'Save audio from a public Instagram Reel when Instagram exposes an audio-only stream.',
  },

  'facebook-reels-downloader': {
    slug: 'facebook-reels-downloader',
    name: 'Facebook Reels Downloader',
    platform: 'facebook',
    mode: 'download',
    metaTitle: 'Facebook Reels Downloader - Save Public Reels | Clipwell',
    metaDescription:
      'Download public Facebook Reels in the quality Facebook exposes. Paste a Reel or share link, pick a format and save. No login, public links only.',
    eyebrow: 'Facebook Reels downloader',
    label: 'Facebook Reels downloader',
    headline: 'Save a public Facebook Reel',
    headlineAccent: 'in the quality it exposes.',
    intro: [
      'Paste a public Facebook Reel link and Clipwell reads the formats Facebook returns for that Reel. You get an MP4 in the available resolutions, with a size estimate beside each option and no account or extension to install.',
      'Reel links come in several shapes: /reel/ paths, page-nested reels, Watch links and fb.watch shortcuts. Clipwell recognises those public shapes, follows share links where Facebook allows it, and rejects profile pages or private posts early.',
    ],
    glance: [
      'Public Facebook Reels, page reels and Watch videos',
      'MP4 downloads in the resolutions Facebook provides',
      'fb.watch and share links resolved when reachable',
      'Post text and captions when Facebook exposes them',
      'No login, cookies or watermark removal',
    ],
    steps: [
      {
        title: 'Copy the Reel link',
        body: 'Open the public Reel, open the menu and choose Copy link. Links often contain /reel/ followed by an identifier; page reels may sit under facebook.com/<page>/reel/. App share links and fb.watch shortcuts are also accepted when they resolve to public content.',
      },
      {
        title: 'Paste it above',
        body: 'Clipwell confirms the address is a public Facebook media link before contacting the backend. A link from another platform gets a direct suggestion for the matching downloader.',
      },
      {
        title: 'Pick a real format and save',
        body: 'The results panel lists only the streams Facebook returned for that Reel. Choose the available resolution and start the download. If Facebook served a single rendition, that is the only option you will see.',
      },
    ],
    features: [
      {
        title: 'Reels and Watch in one tool',
        body: 'Whether the link is a vertical Reel, a page Reel or a horizontal Watch video, the same public-link workflow applies.',
      },
      {
        title: 'No invented resolutions',
        body: 'The quality list is built from the actual renditions Facebook returns. Clipwell does not upscale a smaller source or label a re-encode as 1080p.',
      },
      {
        title: 'Post context stays visible',
        body: 'The creator, description and any caption tracks Facebook exposes are shown beside the download so the file keeps its context.',
      },
      {
        title: 'Honest public limits',
        body: 'Private group posts, friends-only Reels and anything behind a login wall are not accessible. Clipwell explains what it cannot reach instead of failing silently.',
      },
    ],
    article: {
      title: 'Facebook Reels links, quality and what Clipwell saves',
      intro:
        'Facebook Reels reach Clipwell through several URL shapes. The workflow is the same once the link resolves to one public video.',
      sections: [
        {
          heading: 'Which Facebook Reel links work',
          body: [
            'Direct /reel/ and page-nested Reel links are the most reliable inputs. Watch links and fb.watch shortcuts also work when they point at a public video. App share links are followed to the destination post, though an expired share link or a post visible only to signed-in users cannot be resolved.',
            'A profile page, a page timeline or a group feed does not identify one Reel. Open the Reel itself before copying the link.',
          ],
        },
        {
          heading: 'Why a Reel may have only one file option',
          body: [
            'Facebook often serves one rendition for a Reel and several for older videos. Clipwell lists what it gets rather than padding the menu. A single MP4 option at 720p or 1080p is a normal, honest result.',
            'Each option shows the format and an estimated size when Facebook provides one. The saved file is the public file as served.',
          ],
        },
        {
          heading: 'Reels, rights and watermarks',
          body: [
            'Clipwell does not remove platform or creator watermarks, and it does not download private or friends-only posts. Reels often reuse another creator’s music or footage, so save only Reels you own or have permission to use.',
            'Public visibility does not grant reuse rights. Check Facebook’s terms and any music licence before republishing the file.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I download a Facebook Reel?',
        answer:
          'Open the public Reel, choose Copy link from the menu, paste the link above and press Download. Once Clipwell lists the formats Facebook exposes, pick the available resolution and save the MP4. No Facebook account is needed.',
      },
      {
        question: 'Do fb.watch and share links work?',
        answer:
          'Yes, when they resolve to a public video. Clipwell accepts common share links and fb.watch shortcuts. If a share link has expired or leads to a login wall, open the Reel itself and copy the direct link instead.',
      },
      {
        question: 'Can I download Facebook Reels from a private group?',
        answer:
          'No. Group posts, friends-only Reels and content that requires a session are not supported. Clipwell does not accept Facebook cookies or credentials and does not attempt to bypass access controls.',
      },
      {
        question: 'Why is only one quality offered for my Reel?',
        answer:
          'Facebook decides which renditions to publish for each Reel. Many Reels are served in a single resolution. Clipwell lists the actual renditions and does not invent higher-quality options.',
      },
      {
        question: 'Does Clipwell remove the Facebook Reels watermark?',
        answer:
          'No. Clipwell saves the public file as Facebook serves it. It does not strip attribution or offer watermark removal.',
      },
    ],
    related: ['facebook-transcript-generator', 'instagram-reels-downloader', 'video-to-text'],
    cardNote: 'Download public Facebook Reels in the quality Facebook exposes.',
  },

  'tiktok-transcript-generator': {
    slug: 'tiktok-transcript-generator',
    name: 'TikTok Transcript Generator',
    platform: 'tiktok',
    mode: 'transcribe',
    metaTitle: 'TikTok Transcript Generator - Video to Text | Clipwell',
    metaDescription:
      'Turn a public TikTok video into a timestamped transcript. Whisper transcribes the sound on the server. Copy text or export SRT, VTT or TXT. No login.',
    eyebrow: 'TikTok transcript generator',
    label: 'TikTok transcript generator',
    headline: 'Turn a public TikTok into',
    headlineAccent: 'a timestamped transcript.',
    intro: [
      'Paste a public TikTok link and Clipwell extracts only the audio, sends it through Whisper on its own server, and returns the spoken words with timestamps. No video file is prepared on this page and no paid transcription service is involved.',
      'TikTok’s fast resolver does not pass timed caption tracks, so the transcript comes from the sound itself rather than a creator-uploaded CC file. The post description is separate and can still be copied from the results panel.',
    ],
    glance: [
      'Public TikTok videos and short share links',
      'Whisper speech recognition for timestamped segments',
      'SRT, VTT and TXT export when the job finishes',
      'No account, cookies or paid transcription API',
      'Text only — no video file prepared on this page',
    ],
    steps: [
      {
        title: 'Copy the TikTok post link',
        body: 'Open the public video and choose Share > Copy link. Full creator/video addresses and common /t/ or vm.tiktok.com share links are accepted. Photo posts, profile links and private posts are not single videos.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell validates the TikTok link and extracts metadata only. Press Transcribe to start Whisper on the audio stream.',
      },
      {
        title: 'Review, copy or export',
        body: 'Read the timestamped segments, copy plain text for notes or captions, or download SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Text without the video',
        body: 'Only the audio needed for transcription is fetched. The finished video is not offered or stored on this page.',
      },
      {
        title: 'Whisper on the server',
        body: 'Speech recognition runs on Clipwell’s own server with no third-party transcription API and no account to create.',
      },
      {
        title: 'Timestamps on every line',
        body: 'Each segment keeps its start and end time so you can match any line back to the exact moment in the clip.',
      },
      {
        title: 'Useful exports',
        body: 'Copy plain text or save SRT, VTT or TXT in one click once the transcript is ready.',
      },
    ],
    article: {
      title: 'TikTok transcripts: speech recognition and the limits of short clips',
      intro:
        'TikTok has no reliable caption file for every post, so Clipwell builds the transcript from the audio with Whisper.',
      sections: [
        {
          heading: 'Why there is no TikTok caption track to load',
          body: [
            'TikTok videos often carry on-screen text or auto-generated captions inside the app, but Clipwell’s TikTok resolver does not receive a timed caption file it can fetch. Instead, the transcript generator sends the audio through Whisper to produce timestamped text.',
            'That means the transcript reflects what is actually said or sung in the clip, not text typed by the creator. The post description is a separate piece of text and should not be mistaken for a transcript.',
          ],
        },
        {
          heading: 'Short clips, music and accuracy',
          body: [
            'Whisper handles clear speech well, especially in short clips with one voice. Music, lyrics, heavy effects, accents and several speakers talking over each other increase the chance of errors. Trending sounds are often lyrics rather than speech, so the transcript may repeat lines or mishear words.',
            'Treat a generated transcript as a careful draft. If you need a quote or accessibility text, listen once and correct names, numbers and slang before publishing.',
          ],
        },
        {
          heading: 'What is kept and for how long',
          body: [
            'Transcripts are temporary and expire automatically. Clipwell does not build a transcript library, and the audio fetched for Whisper is not kept after the job finishes.',
            'No TikTok login or cookies are used. The link has to open publicly in a browser without signing in.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from a TikTok video?',
        answer:
          'Copy the public TikTok link, paste it above and press Transcribe. Clipwell fetches only the audio and runs Whisper on the server, then shows the spoken words with timestamps ready to copy or export.',
      },
      {
        question: 'Does it use TikTok’s own captions or CC?',
        answer:
          'No. Clipwell’s TikTok resolver does not receive timed caption tracks, so the transcript is generated from the audio with Whisper rather than loaded from a creator caption file.',
      },
      {
        question: 'Can I export the transcript as SRT or VTT?',
        answer:
          'Yes. Once the transcript is ready, copy the plain text or download it as SRT, VTT or TXT. SRT and VTT include timestamps for editors and subtitle tools.',
      },
      {
        question: 'Why does the transcript include wrong lyrics or words?',
        answer:
          'Whisper recognises speech from audio and can mishear music, lyrics, accents, slang and overlapping voices. Trending sounds are often lyrics, so the text follows what the sound resembles rather than what a creator wrote.',
      },
      {
        question: 'Can I transcribe a private TikTok?',
        answer:
          'No. Private, friends-only and login-gated videos are not supported, and Clipwell does not accept TikTok cookies or credentials.',
      },
      {
        question: 'Is the TikTok transcript generator free?',
        answer:
          'Yes. No account or payment is required. Longer videos take longer to transcribe, and only one transcription runs at a time to keep the service responsive.',
      },
    ],
    related: ['video-to-text', 'tiktok-to-mp3', 'instagram-transcript-generator'],
    cardNote: 'Transcribe a public TikTok video with Whisper and export SRT, VTT or TXT.',
  },

  'instagram-transcript-generator': {
    slug: 'instagram-transcript-generator',
    name: 'Instagram Transcript Generator',
    platform: 'instagram',
    mode: 'transcribe',
    metaTitle: 'Instagram Reel Transcript Generator | Clipwell',
    metaDescription:
      'Get a timestamped transcript from a public Instagram Reel, feed video or IGTV post. Load captions when exposed or use Whisper. Export SRT, VTT or TXT.',
    eyebrow: 'Instagram transcript generator',
    label: 'Instagram transcript generator',
    headline: 'Turn a public Reel into',
    headlineAccent: 'searchable, timestamped text.',
    intro: [
      'Paste a public Instagram Reel, feed video or IGTV link and Clipwell reads the post, then helps you get the words with timestamps. If the post exposes timed caption tracks, you can load them in one click; otherwise Whisper transcribes the audio on the server.',
      'It is a text-first page: no video file is prepared and no Instagram login is involved. The post description is shown separately from the transcript, so the creator’s written caption and the spoken words are not mixed together.',
    ],
    glance: [
      'Public Instagram Reels, feed videos and IGTV',
      'Timed platform captions loaded when the post exposes them',
      'Whisper fallback that works even without caption tracks',
      'Timestamped segments with SRT, VTT and TXT export',
      'No login, cookies or watermark removal',
    ],
    steps: [
      {
        title: 'Copy the public post link',
        body: 'Open the Reel or video, tap the three-dot menu and choose Copy link. Reel links use /reel/; feed videos may use /p/ or /tv/. App share links (instagram.com/share/...) are followed automatically. Profile and story links are not supported.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell validates the link and reads the public post. If timed captions are listed, use Load timed captions. For any post, Transcribe with AI runs Whisper on the extracted audio.',
      },
      {
        title: 'Copy or export the text',
        body: 'Read the timestamped segments, copy plain text for notes or summaries, or download SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'Captions when the post has them',
        body: 'If Instagram lists timed caption tracks for the post, they appear in the transcript panel and can be loaded directly with their original timings.',
      },
      {
        title: 'Whisper for everything else',
        body: 'No caption track? Whisper transcribes the audio on the server without a paid API or an account.',
      },
      {
        title: 'Description kept separate',
        body: 'The creator’s written post caption is not a transcript. Clipwell keeps the post text distinct from timed spoken text.',
      },
      {
        title: 'Ready-to-use exports',
        body: 'Copy the text or save SRT, VTT or TXT once the transcript is ready.',
      },
    ],
    article: {
      title: 'Instagram Reel transcripts: captions vs. Whisper vs. the post caption',
      intro:
        'Three different things are often called a caption on Instagram. Knowing which one you need makes the result much more useful.',
      sections: [
        {
          heading: 'The post caption, timed captions and a transcript',
          body: [
            'The post caption is the description the creator writes under the Reel. Timed captions are subtitle tracks attached to the video. A transcript is the full spoken text with timestamps, whether it came from those subtitles or from speech recognition.',
            'Clipwell shows the description separately and keeps the transcript panel for timed text. If a Reel has no timed caption track, the post caption still cannot stand in for a transcript.',
          ],
        },
        {
          heading: 'When Instagram exposes captions',
          body: [
            'Some posts include timed caption tracks, often auto-generated. When Instagram lists them for a public post, Clipwell shows them in the transcript panel so you can load them with their original timing.',
            'When no track is listed, Transcribe with AI extracts the audio and runs Whisper on the server. Music-heavy Reels with little speech may produce short or empty transcripts, and the panel tells you when no speech was detected.',
          ],
        },
        {
          heading: 'Accuracy and privacy',
          body: [
            'Whisper is strong on clear speech but can mishear names, numbers, accents and overlapping voices. Lyrics and background music make errors more likely. Review anything you plan to quote or publish.',
            'Transcripts are temporary and expire automatically. Clipwell does not keep a transcript library or retain the audio after the job finishes, and no Instagram sign-in is involved.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I transcribe an Instagram Reel?',
        answer:
          'Open the public Reel, copy its link, paste it above and press Transcribe. Clipwell reads the post, then lets you load timed captions if the post exposes them or run Whisper on the audio. The result appears with timestamps ready to copy or export.',
      },
      {
        question: 'Can I get an Instagram transcript without logging in?',
        answer:
          'Yes. Clipwell does not ask for an Instagram account or cookies. The post itself must be public. Private accounts, close friends posts, stories and login-only videos are not supported.',
      },
      {
        question: 'What is the difference between the post caption and a transcript?',
        answer:
          'The post caption is the creator’s written description. A transcript is the timed spoken text of the video. Clipwell keeps them separate so you can copy the description for context or export the transcript as SRT, VTT or TXT.',
      },
      {
        question: 'Why is my Reel transcript empty or inaccurate?',
        answer:
          'Reels with music, lyrics, little speech or overlapping voices are harder for speech recognition. If the post had no caption track and Whisper found no recognisable speech, the panel says so instead of inventing text.',
      },
      {
        question: 'Can I save an Instagram transcript as SRT or VTT?',
        answer:
          'Yes. Transcripts can be exported as SRT, VTT or plain TXT. SRT and VTT include timestamps, while TXT gives you clean text for notes and summaries.',
      },
    ],
    related: ['video-to-text', 'instagram-audio-downloader', 'instagram-reels-downloader'],
    cardNote: 'Transcribe a public Instagram Reel using captions when exposed or Whisper.',
  },

  'facebook-transcript-generator': {
    slug: 'facebook-transcript-generator',
    name: 'Facebook Transcript Generator',
    platform: 'facebook',
    mode: 'transcribe',
    metaTitle: 'Facebook Video Transcript Generator | Clipwell',
    metaDescription:
      'Get a timestamped transcript from a public Facebook video or Reel. Load captions when exposed or transcribe with Whisper. Export SRT, VTT or TXT.',
    eyebrow: 'Facebook transcript generator',
    label: 'Facebook transcript generator',
    headline: 'Turn a public Facebook video',
    headlineAccent: 'into timestamped text.',
    intro: [
      'Paste a public Facebook video, Reel or Watch link and Clipwell reads the post, then helps you get a transcript. If Facebook exposes timed caption tracks for the video, load them in one click; if not, Whisper transcribes the audio on the server.',
      'No video file is prepared on this page and no Facebook login is needed. Public posts only: private group videos, friends-only Reels and anything behind a login wall are outside the tool’s scope.',
    ],
    glance: [
      'Public Facebook videos, Reels and Watch posts',
      'Timed captions loaded when Facebook exposes them',
      'Whisper transcription when no caption track exists',
      'Timestamped segments with SRT, VTT and TXT export',
      'Text only — no video file prepared',
    ],
    steps: [
      {
        title: 'Copy the public video link',
        body: 'Open the post, open its menu and choose Copy link. Direct video, Reel and Watch links work, and common share links are followed when they resolve to public content. A page or group feed is not a single video link.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell validates the Facebook link and reads the public post. If timed captions are listed, load them directly. Otherwise, or for a fresh transcript, run Transcribe with AI to send the audio through Whisper.',
      },
      {
        title: 'Copy or export the result',
        body: 'Read the timestamped segments, copy plain text for notes, or download SRT, VTT or TXT for editing and subtitles.',
      },
    ],
    features: [
      {
        title: 'Captions when Facebook has them',
        body: 'Creators sometimes upload subtitles and Facebook generates captions for some videos. When a timed track is listed, it can be loaded with its published timings.',
      },
      {
        title: 'Whisper fallback',
        body: 'If no caption track is available, Whisper transcribes the audio on the server. No paid transcription API is involved.',
      },
      {
        title: 'Reels and long videos',
        body: 'The same flow handles short Reels and longer public videos or replays. Longer audio simply takes longer to transcribe.',
      },
      {
        title: 'Text-first workflow',
        body: 'Only the audio needed for transcription is fetched. The finished video is never offered on this page.',
      },
    ],
    article: {
      title: 'Facebook video transcripts: creator captions, auto captions and Whisper',
      intro:
        'Facebook caption availability varies from post to post. Clipwell checks what the public video exposes and fills the gap with speech recognition.',
      sections: [
        {
          heading: 'Where Facebook captions come from',
          body: [
            'Some creators upload subtitle tracks with their videos, and Facebook generates captions for other videos. When a timed track is listed for the public post, Clipwell shows it in the transcript panel so you can load it with its original timings.',
            'Many posts expose no timed track at all. For those, Transcribe with AI fetches only the audio and runs Whisper on the server to build timestamped segments.',
          ],
        },
        {
          heading: 'What affects transcript accuracy',
          body: [
            'Whisper works best on clear speech in a single language. Background noise, music, accents, technical terms and several people speaking at once can lead to mistakes, especially in group videos and live replays. Reels with licensed music may produce lyrics or no speech at all.',
            'Review names, numbers and quotes before using a generated transcript in published work.',
          ],
        },
        {
          heading: 'Public access and privacy',
          body: [
            'Clipwell only reads public Facebook posts. Private group content, friends-only videos and posts that require a login are not supported, and no Facebook cookies or credentials are accepted.',
            'Transcripts are held temporarily and expire automatically. The audio fetched for Whisper is not kept after the job finishes and no transcript library is built.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from a Facebook video?',
        answer:
          'Copy the link to a public Facebook video, Reel or Watch post, paste it above and press Transcribe. Clipwell loads a timed caption track when the post exposes one, or runs Whisper on the audio otherwise, then shows the timestamped text to copy or export.',
      },
      {
        question: 'Does it work with Facebook Reels?',
        answer:
          'Yes, for public Reels. Paste the Reel link the same way as any other Facebook video. If no caption track is exposed, Whisper transcribes the audio.',
      },
      {
        question: 'Can I transcribe a video from a private Facebook group?',
        answer:
          'No. Group posts and friends-only content cannot be read without a session, and Clipwell does not accept Facebook credentials or cookies.',
      },
      {
        question: 'Why are some names and words wrong?',
        answer:
          'Generated transcripts use speech recognition. Names, numbers, accents, music and overlapping speakers are common sources of errors. Captions uploaded by the creator are usually more accurate when they exist.',
      },
      {
        question: 'Can I export the transcript as SRT, VTT or TXT?',
        answer:
          'Yes. Every finished transcript can be copied as plain text or downloaded as SRT, VTT or TXT, with timestamps included in the subtitle formats.',
      },
    ],
    related: ['facebook-reels-downloader', 'video-to-text', 'instagram-transcript-generator'],
    cardNote: 'Generate a timestamped transcript from a public Facebook video or Reel.',
  },

  'twitch-transcript-generator': {
    slug: 'twitch-transcript-generator',
    name: 'Twitch Transcript Generator',
    platform: 'twitch',
    mode: 'transcribe',
    metaTitle: 'Twitch Transcript Generator - VODs & Clips | Clipwell',
    metaDescription:
      'Turn a public Twitch VOD, highlight or clip into a timestamped transcript. Load captions when exposed or transcribe with Whisper. Export SRT, VTT or TXT.',
    eyebrow: 'Twitch transcript generator',
    label: 'Twitch transcript generator',
    headline: 'Turn a public Twitch VOD or clip',
    headlineAccent: 'into timestamped text.',
    intro: [
      'Paste a public Twitch VOD, highlight or clip link and Clipwell reads the stream, then produces a transcript with timestamps. If Twitch exposes timed captions for that video, load them directly; otherwise Whisper transcribes the audio on the server.',
      'The page is text-only: no video file is prepared, no Twitch login is used and live channels are not supported because there is no finished audio file to process.',
    ],
    glance: [
      'Public Twitch VODs, highlights and clips',
      'Platform captions loaded when Twitch exposes them',
      'Whisper transcription for streams without captions',
      'Timestamped text with SRT, VTT and TXT export',
      'No login — live channels are not supported',
    ],
    steps: [
      {
        title: 'Copy the VOD or clip link',
        body: 'Open the finished VOD, highlight or clip on Twitch and copy its address. VODs use twitch.tv/videos/<id>; clips use clips.twitch.tv/<slug> or /<channel>/clip/<slug>. A live channel page is not a finished video.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell confirms the link is a Twitch video or clip before contacting the backend. The public item is read and the transcript panel opens.',
      },
      {
        title: 'Load captions or transcribe',
        body: 'If Twitch lists timed caption tracks, load them with one click. For any VOD or clip, Transcribe with AI fetches the audio and runs Whisper on the server. Long streams take proportionally longer and only one transcription runs at a time.',
      },
      {
        title: 'Copy or export',
        body: 'Copy plain text for notes or search, or download SRT, VTT or TXT for an editor or subtitle workflow.',
      },
    ],
    features: [
      {
        title: 'VODs, highlights and clips',
        body: 'The same flow covers full VODs, highlighted portions and short clips, as long as the link points to a finished public item.',
      },
      {
        title: 'Captions or Whisper',
        body: 'If timed captions are listed for the video, they can be loaded with their original timing. If not, Whisper builds timestamped segments from the audio.',
      },
      {
        title: 'Long streams welcome',
        body: 'There is no fixed VOD length limit. Multi-hour streams take longer on CPU, and the panel shows the current stage while Whisper works.',
      },
      {
        title: 'Temporary output',
        body: 'Transcripts expire automatically and the audio is not kept after the job finishes.',
      },
    ],
    article: {
      title: 'Transcribing Twitch VODs and clips: what to expect from a stream',
      intro:
        'Twitch audio is noisier than a typical YouTube video: game sound, music, alerts and chat interactions all compete with the streamer’s voice. That shapes what a transcript can deliver.',
      sections: [
        {
          heading: 'Full VODs, highlights and clips',
          body: [
            'A VOD link points to a full broadcast saved by Twitch, a highlight is an edited excerpt and a clip is a short cut made by a viewer. Clipwell accepts all three public forms and keeps the transcript separate from the video file.',
            'Live channels are rejected because there is no finished audio file to transcribe. Wait for the VOD to be published or use a clip once it exists.',
          ],
        },
        {
          heading: 'Captions and Whisper on stream audio',
          body: [
            'When Twitch lists timed captions for a video, the transcript panel can load them with their published timing. Many streams have no usable caption track, so Whisper transcribes the audio instead.',
            'Expect more errors than in clean speech. Background music, sound effects, game dialogue, shouting and overlapping voices can confuse speech recognition, and names, game terms and slang are frequently misspelled. Long VODs take proportionally longer on CPU, with one transcription running at a time.',
          ],
        },
        {
          heading: 'Searching and storing a long transcript',
          body: [
            'A timestamped transcript is useful for finding a moment in a multi-hour stream, quoting a streamer, drafting chapter notes or creating subtitles. Plain text is handy for searching, while SRT and VTT keep the timings an editor needs.',
            'Transcripts are held temporarily and expire automatically. Clipwell does not build a transcript library and does not keep the audio after the job finishes.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript of a Twitch VOD?',
        answer:
          'Open the finished public VOD, copy its link and paste it above. Press Transcribe, then load timed captions if Twitch lists them or run Transcribe with AI to transcribe the audio with Whisper. The result is shown with timestamps ready to copy or export.',
      },
      {
        question: 'Can I transcribe a Twitch clip?',
        answer:
          'Yes. Paste a clips.twitch.tv link or a /clip/ URL. Short clips are quicker to process, and the transcript includes timestamps for each segment.',
      },
      {
        question: 'Can I transcribe a live Twitch stream?',
        answer:
          'No. A live broadcast has no finished audio file to process. Wait for the VOD or use a clip once one has been created.',
      },
      {
        question: 'How long does a long VOD take to transcribe?',
        answer:
          'There is no fixed length limit, but transcription runs on CPU and only one job runs at a time. A multi-hour VOD can take a long time; the progress panel shows the current stage and estimate when available.',
      },
      {
        question: 'How accurate is a Twitch transcript?',
        answer:
          'It depends on the audio. Clean speech transcribes well; game sound, music, effects and overlapping voices increase errors, and names and game-specific terms are often wrong. Treat the transcript as a draft and review quotes.',
      },
      {
        question: 'Are Twitch transcripts stored?',
        answer:
          'No. Transcripts are temporary and expire automatically, and the audio is not kept after the job finishes.',
      },
    ],
    related: ['video-to-text', 'kick-transcript-generator', 'youtube-transcript-generator'],
    cardNote: 'Transcribe a public Twitch VOD or clip with timestamps.',
  },

  'kick-transcript-generator': {
    slug: 'kick-transcript-generator',
    name: 'Kick Transcript Generator',
    platform: 'kick',
    mode: 'transcribe',
    metaTitle: 'Kick Transcript Generator - VODs & Clips | Clipwell',
    metaDescription:
      'Generate a timestamped transcript from a public Kick VOD or clip. Whisper transcribes the audio on the server. Copy text or export SRT, VTT or TXT.',
    eyebrow: 'Kick transcript generator',
    label: 'Kick transcript generator',
    headline: 'Turn a public Kick VOD or clip',
    headlineAccent: 'into a timestamped transcript.',
    intro: [
      'Paste a public Kick VOD or clip link and Clipwell reads the stream, then returns the spoken words with timestamps. If Kick exposes timed captions for the video you can load them; in most cases Whisper transcribes the audio on the server.',
      'The page is text-only: only the audio needed for transcription is fetched, no video file is prepared and no Kick login or cookies are used. Live channels are not supported.',
    ],
    glance: [
      'Public Kick VODs and clips',
      'Whisper speech recognition on the server',
      'Timed captions loaded when Kick exposes them',
      'Timestamped segments with SRT, VTT and TXT export',
      'Text only — no video file prepared',
    ],
    steps: [
      {
        title: 'Copy the VOD or clip link',
        body: 'Open the finished public VOD or clip on Kick and copy its address. VOD links usually contain ?video= or a /video path; clips contain ?clip= or a /clip path. A bare channel URL is not a media link.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell validates the Kick link before contacting the backend, then reads the public item and opens the transcript panel.',
      },
      {
        title: 'Load captions or run Whisper',
        body: 'If timed caption tracks are listed, load them directly. Otherwise press Transcribe with AI to fetch the audio and run Whisper on the server. Longer VODs take longer and one transcription runs at a time.',
      },
      {
        title: 'Copy or export the text',
        body: 'Copy plain text for notes, or download SRT, VTT or TXT with timestamps for editing or subtitles.',
      },
    ],
    features: [
      {
        title: 'VODs and clips, not live channels',
        body: 'Kick links that identify a finished VOD or clip are handled. A live channel page has no finished audio and is rejected.',
      },
      {
        title: 'Whisper on Clipwell’s server',
        body: 'No paid transcription API and no account. Speech recognition runs on the backend.',
      },
      {
        title: 'Timestamps kept',
        body: 'Segments carry start and end times so you can match each line back to the stream.',
      },
      {
        title: 'Temporary by design',
        body: 'Transcripts expire automatically and the audio is not kept once the job finishes.',
      },
    ],
    article: {
      title: 'Kick VOD transcripts: stream audio, Whisper and realistic accuracy',
      intro:
        'Kick streams are often long, music-heavy and full of game audio. A transcript is still useful, but it helps to know what speech recognition can and cannot catch.',
      sections: [
        {
          heading: 'Which Kick links can be transcribed',
          body: [
            'A finished VOD or a clip is required. Kick addresses usually include a query parameter such as ?video= or ?clip=, or a nested path under the channel name. Clipwell checks for those shapes before sending anything to the backend.',
            'Live channels are not supported because there is no completed audio file to process. Wait until the VOD is available or find a clip of the moment you need.',
          ],
        },
        {
          heading: 'Captions and Whisper on Kick audio',
          body: [
            'Kick rarely exposes timed caption files to the extractor, so in most cases the transcript comes from Whisper listening to the audio. If a caption track is listed for a particular video, the transcript panel lets you load it with its original timings instead.',
            'Whisper is good with clear speech and struggles with music, shouting, game dialogue, sound effects and overlapping voices. Streamer slang, player names and in-jokes are often misspelled. Treat the result as a draft before quoting it.',
          ],
        },
        {
          heading: 'Long streams and retention',
          body: [
            'Long VODs are allowed and take proportionally longer to process. Only one transcription runs at a time, and the panel shows the current stage and progress while Whisper works.',
            'Transcripts are temporary and expire automatically. Clipwell does not build a transcript library and discards the audio after the job finishes.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from a Kick VOD?',
        answer:
          'Open the finished public VOD, copy its link, paste it above and press Transcribe. Clipwell fetches only the audio and runs Whisper on the server, then shows timestamped text you can copy or export as SRT, VTT or TXT.',
      },
      {
        question: 'Can I transcribe a Kick clip?',
        answer:
          'Yes. Paste the clip link, including its ?clip= parameter or /clip path. Short clips finish much faster than full VODs.',
      },
      {
        question: 'Can I transcribe a live Kick stream?',
        answer:
          'No. Live channels have no finished audio file. Wait for the VOD to be published or use a clip.',
      },
      {
        question: 'How accurate is a Kick transcript?',
        answer:
          'Clear speech transcribes well, but music, game sound, effects and overlapping voices cause errors, and names or slang are often wrong. Review anything you plan to quote or publish.',
      },
      {
        question: 'Is there a length limit?',
        answer:
          'No fixed limit. Long VODs take proportionally longer on CPU, and only one transcription runs at a time to keep the server responsive.',
      },
      {
        question: 'Are my Kick transcripts stored?',
        answer:
          'No. Transcripts are temporary and expire automatically, and the audio is not retained after the job finishes.',
      },
    ],
    related: ['video-to-text', 'twitch-transcript-generator', 'tiktok-transcript-generator'],
    cardNote: 'Transcribe a public Kick VOD or clip with Whisper and timestamps.',
  },

  'twitter-transcript-generator': {
    slug: 'twitter-transcript-generator',
    name: 'X (Twitter) Transcript Generator',
    platform: 'twitter',
    mode: 'transcribe',
    metaTitle: 'X (Twitter) Transcript Generator - Video to Text | Clipwell',
    metaDescription:
      'Turn a public X (Twitter) video post into a timestamped transcript. Load captions when exposed or transcribe the audio with Whisper. Export SRT, VTT or TXT. No login.',
    eyebrow: 'X (Twitter) transcript generator',
    label: 'X transcript generator',
    headline: 'Turn a public X video post',
    headlineAccent: 'into timestamped text.',
    intro: [
      'Paste a public X (Twitter) post that contains native video and Clipwell reads the post, then helps you turn it into text with timestamps. If the public post exposes a timed caption track, you can load it directly; if it does not, Whisper transcribes the audio on the server.',
      'This is a text-first page: no video file is prepared and no X login, cookies or paid transcription API are involved. The post text is shown separately from the transcript, so the author\'s written words and the spoken audio are not mixed together.',
    ],
    glance: [
      'Public X posts with native video, on x.com or twitter.com',
      'Platform captions loaded when the post exposes a timed track',
      'Whisper transcription for posts without caption tracks',
      'Timestamped segments with SRT, VTT and TXT export',
      'No X login, cookies or paid transcription service',
    ],
    steps: [
      {
        title: 'Copy the direct post URL',
        body: 'Open the public post, tap Share or the post menu, then choose Copy link. A direct status URL contains /status/ and a numeric ID. Expand a t.co short link in a browser first; profile pages, search results and Spaces links are not single video posts.',
      },
      {
        title: 'Paste it above and press Transcribe',
        body: 'Clipwell checks that the host is x.com or twitter.com and that the path identifies a status, then reads the public post. No video file is prepared on this page; the transcript panel opens alongside the post details.',
      },
      {
        title: 'Load captions or run Whisper',
        body: 'If a timed track is listed under Platform captions, choose it and click Load timed captions. If none is listed, click Transcribe with AI. Clipwell fetches only the audio needed for Whisper and builds timestamped segments on its own server.',
      },
      {
        title: 'Copy the text or export a file',
        body: 'Read the timestamped segments, copy plain text for notes or summaries, or download SRT, VTT or TXT for an editor or subtitle workflow. Transcripts are temporary, so save the export if you need to keep it.',
      },
    ],
    features: [
      {
        title: 'Public X video posts only',
        body: 'Direct status links on x.com and twitter.com work. Protected accounts, subscriber-only posts, Spaces, live broadcasts and t.co redirects are outside the public-only scope.',
      },
      {
        title: 'Captions when X exposes them',
        body: 'If the public post lists a timed caption track, it appears under Platform captions with its language and source label, ready to load with its original timings.',
      },
      {
        title: 'Whisper when captions are missing',
        body: 'Many X posts expose no timed subtitle track. Transcribe with AI fetches only the audio and runs Whisper locally on the server, with no paid API or account.',
      },
      {
        title: 'Post text stays separate',
        body: 'The written post is shown as its own description with a copy action. It is useful context, but it is not merged into the transcript of what is actually said.',
      },
    ],
    article: {
      title: 'X transcripts: post text, timed captions and Whisper',
      intro:
        'A video post on X can contain a written caption, timed subtitles or neither. Knowing which piece of text you need makes the result far more useful.',
      sections: [
        {
          heading: 'The post text is not a transcript',
          body: [
            'An X post can carry a long written caption, hashtags, mentions, links and a video. That text is useful context, but it is not what the speaker says in the clip. Clipwell shows the post text in its own description block with a copy action and keeps the transcript panel separate. If you only need the written post, you can copy it without running transcription; if you need the spoken words, use the transcript panel.',
            'Keeping the two apart matters for quotes and accessibility. A creator may write a short summary while the video contains a fuller explanation, or the post may be in a different language from the speech. Treat the description as the author\'s framing and the transcript as a machine-checked draft of the audio.',
          ],
        },
        {
          heading: 'When an X post exposes timed captions',
          body: [
            'Some X video posts include subtitle tracks; many do not. When a public post exposes a track that Clipwell can read, it appears under Platform captions with its language and a creator-provided or auto-generated label. Choose the track and click Load timed captions to see its original segment timing. Captions load immediately because they do not require speech recognition.',
            'If no caption track is listed, that means none was returned for the post, not that the video has no speech. Protected accounts, subscriber-only posts, Spaces and live broadcasts are not readable without a session, and Clipwell does not sign in or accept cookies to reach them.',
          ],
        },
        {
          heading: 'How Whisper transcribes the audio',
          body: [
            'When no caption track is available, or when you want a transcript of the actual audio, click Transcribe with AI. Clipwell fetches only the audio needed for the job and runs Whisper on its own server. Each segment is returned with a start and end time, so you can match a line back to the exact moment in the video. No paid transcription API is involved.',
            'Accuracy depends on the recording. Clear speech from one speaker transcribes well. Music, crowd noise, overlapping voices, strong accents, game audio and very short clips are harder, and names, handles, numbers and slang are often misheard. A post whose audio is only music may produce no speech at all; in that case the panel reports that no recognisable speech was found instead of inventing lines.',
          ],
        },
        {
          heading: 'Multiple videos, long posts and temporary text',
          body: [
            'Most X videos are short, so Whisper usually finishes quickly. Longer videos take longer, and the server runs one transcription at a time to keep the queue responsive. Keep the tab open to follow the stage and progress; if the service is busy, a clear message explains the queue instead of a silent spinner.',
            'Some posts attach more than one video. Clipwell works on the first media entry the public post exposes, so check the thumbnail and title before you transcribe. It does not build a multi-file archive from a thread or a multi-video post. Transcripts are temporary and expire automatically, so copy the text or export SRT, VTT or TXT if you need to keep it. Only transcribe media you own or have permission to use.',
          ],
        },
      ],
    },
    faqs: [
      {
        question: 'How do I get a transcript from an X (Twitter) video?',
        answer:
          'Copy the public post link, paste it above and press Transcribe. Clipwell reads the post and opens the transcript panel. Load a timed caption track if one is listed, or click Transcribe with AI to run Whisper on the audio. The result appears with timestamps ready to copy or export.',
      },
      {
        question: 'Does Clipwell work with both x.com and twitter.com links?',
        answer:
          'Yes. Both domains are accepted, including the usual username/status and i/status URL shapes. A t.co short link is rejected because it can redirect anywhere; open it once in a browser and paste the final status URL instead.',
      },
      {
        question: 'Can I transcribe a protected or subscriber-only X post?',
        answer:
          'No. Protected accounts and subscriber-only posts require a signed-in session. Clipwell works only with public posts and does not ask for X credentials, cookies or login access.',
      },
      {
        question: 'What if the X video has no captions?',
        answer:
          'Use Transcribe with AI. Whisper recognises speech from the audio even when the post exposes no timed caption track. Music-heavy or silent videos may return no speech or inaccurate text, and the panel says so rather than inventing a transcript.',
      },
      {
        question: 'Is the written X post included in the transcript?',
        answer:
          'No. The post text is shown separately as a description you can copy, while the transcript contains only the timed spoken words from the caption track or Whisper. That keeps the author\'s written caption distinct from the audio.',
      },
      {
        question: 'Can I export an X transcript as SRT or VTT?',
        answer:
          'Yes. Once a transcript is ready, copy the plain text or download it as SRT, VTT or TXT. SRT and VTT keep the timestamps for editors and subtitle tools, while TXT gives you clean text for notes.',
      },
      {
        question: 'Can I transcribe Spaces, live video or a post with several videos?',
        answer:
          'Spaces and live broadcasts are not supported because they are not finished public video posts. If a public post contains several videos, Clipwell processes the first media entry the post exposes; check the thumbnail and title before transcribing.',
      },
    ],
    related: ['video-to-text', 'instagram-transcript-generator', 'youtube-transcript-generator'],
    cardNote: 'Transcribe a public X post with captions when exposed or Whisper.',
    dateModified: '2026-12-30',
  },
};

export const TOOL_SLUGS = Object.keys(TOOLS);

export const FEATURED_TOOL_SLUGS = [
  'youtube-to-mp3',
  'tiktok-to-mp3',
  'instagram-reels-downloader',
  'youtube-shorts-downloader',
  'youtube-transcript-generator',
  'video-to-text',
] as const;

export function toolsForPlatform(platform: PlatformKey): ToolContent[] {
  return TOOL_SLUGS.map((slug) => TOOLS[slug]).filter((tool) => tool.platform === platform);
}

export function relatedTools(slugs: readonly string[]): ToolContent[] {
  return slugs.map((slug) => TOOLS[slug]).filter((tool): tool is ToolContent => Boolean(tool));
}
