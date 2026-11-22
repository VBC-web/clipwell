import type { PlatformContent } from './types';

export const threads: PlatformContent = {
  key: 'threads',
  metaTitle: 'Threads Video Downloader — Save Public Post Video | Clipwell',
  metaDescription:
    'Download native video from public Threads posts in the qualities Threads exposes. Copy post text and captions when available. Private posts and live video are unsupported.',
  eyebrow: 'Threads downloader',
  headline: 'From the post,',
  headlineAccent: 'not the feed.',
  intro: [
    'Threads posts can contain native video alongside text and images. Clipwell starts from one direct post URL, extracts the native video the post exposes and shows the available renditions before you download.',
    'The tool works only with public posts. Private accounts and live video are not supported. Post text, author, duration and caption tracks are displayed alongside the media so the file keeps its context when you archive it.',
  ],
  glance: [
    'Public Threads posts containing native video',
    'Available MP4 renditions and source details',
    'Post text and caption access when exposed',
  ],
  steps: [
    {
      title: 'Copy the post’s direct URL',
      body: 'Open the post and use Copy link. A direct post URL contains /post/ and a code. Profile pages and feed links are not reliable inputs.',
    },
    {
      title: 'Paste it above',
      body: 'Clipwell checks that the host is threads.net or threads.com and that the path identifies a post. A link from any other platform is rejected with a suggestion for the right downloader.',
    },
    {
      title: 'Pick the video',
      body: 'One post can expose one or more video entries. Choose an available quality and save the file.',
    },
  ],
  features: [
    {
      title: 'Both Threads domains',
      body: 'threads.net and threads.com links are accepted. You do not need to rewrite a shared URL before using the downloader.',
    },
    {
      title: 'Post context stays attached',
      body: 'Author, post text, duration and available captions are shown with the preview so the saved file keeps its source context.',
    },
    {
      title: 'Honest quality list',
      body: 'Only the video renditions Threads exposes for that post are listed. No invented resolutions.',
    },
    {
      title: 'Temporary processing',
      body: 'Downloaded files are written to temporary storage and removed automatically after expiry.',
    },
  ],
  problems: [
    {
      problem: 'The link is a profile or feed page',
      solution: 'Threads profile pages do not identify one piece of media. Open the individual post and copy its direct link.',
    },
    {
      problem: 'The post is private',
      solution: 'Clipwell cannot access private accounts or posts behind a login. Only public posts are supported.',
    },
    {
      problem: 'No video format was returned',
      solution: 'The post may contain only images or text. Clipwell only downloads native video.',
    },
  ],
  faqs: [
    {
      question: 'Can I download private Threads posts?',
      answer: 'No. Clipwell only handles public posts. It does not accept cookies, passwords or private content.',
    },
    {
      question: 'Does Clipwell store my downloads?',
      answer: 'Downloads are written to temporary storage and removed automatically, normally within 15 minutes.',
    },
    {
      question: 'Why are only some qualities shown?',
      answer: 'The list is generated from the formats the platform actually exposes for that specific post.',
    },
  ],
  article: {
    title: 'Threads video downloader for public posts',
    intro: 'Threads is Meta’s text-and-media platform. Clipwell reads a public post, extracts the native video the post exposes and prepares it for download.',
    sections: [
      {
        heading: 'How Threads video downloading works',
        body: [
          'Clipwell validates the Threads host and post path before sending anything to the backend. The backend reads public metadata only.',
          'Available video renditions are listed honestly. No invented resolutions.',
        ],
      },
      {
        heading: 'Supported link shapes',
        body: [
          'Direct post links from threads.net and threads.com are accepted. Profile and feed pages are rejected.',
        ],
      },
    ],
  },
  sourceNotes: [
    'Threads extraction relies on yt-dlp’s Threads extractor. Availability depends on Meta’s public API.',
  ],
};
