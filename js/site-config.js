/* =========================================================
   RAJ PAIK — Site content settings
   Edit this file to add real content. Sections that depend on it stay hidden
   until it has entries, so nothing empty or fake is ever shown.
   After editing, bump ?v= on this file's <script> tag in the pages (cache busting).
   ========================================================= */
window.RP_SITE = {

  // Official profiles (used for footer/contact links and tracking)
  social: {
    linkedin: 'https://www.linkedin.com/in/therajpaik',
    youtube: 'https://www.youtube.com/@RajPaikStudio',
    instagram: 'https://www.instagram.com/rajpaikstudio/',
    x: 'https://x.com/therajpaik'
  },

  // "Conversations with Raj": the section appears once at least one video is listed.
  // id = the part after "v=" in a YouTube link, e.g. https://www.youtube.com/watch?v=AbC123xyz → 'AbC123xyz'
  youtube: {
    channel: 'https://www.youtube.com/@RajPaikStudio',
    videos: [
      // { id: 'AbC123xyz', title: 'Building a manufacturing business from scratch' }
    ]
  },

  // "Behind the Businesses": real photographs only (never stock). Put files in assets/behind/.
  behindTheBusinesses: [
    // { src: 'assets/behind/admire-upholstery.jpg', alt: 'Upholstery work on the Admire production floor', caption: 'Upholstery line', venture: 'Admire Furniture' }
  ],

  // Media: real interviews, podcasts, talks, collaborations or press only.
  // type: 'Interview' | 'Podcast Conversation' | 'Speaking Engagement' | 'Business Collaboration' | 'Press Feature'
  media: [
    // { type: 'Podcast Conversation', title: 'Episode title', outlet: 'Show name', date: '2027-01-15', url: 'https://…' }
  ],

  // Google Analytics 4 measurement ID, e.g. 'G-XXXXXXXXXX'. Empty = no analytics, no cookies, no banner.
  // When set, visitors are asked for consent first; nothing loads until they accept.
  analytics: {
    ga4Id: ''
  }
};
