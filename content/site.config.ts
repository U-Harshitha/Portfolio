// ─────────────────────────────────────────────────────────────
//  The one file that controls the whole site.
//  Change a value, save, and the site rebuilds. No layout code needed.
// ─────────────────────────────────────────────────────────────

const site = {
  name: 'Harshitha Upadhyayula',
  shortName: 'Harshitha',
  // Shown under your name. Draft written from your brief, rewrite freely.
  tagline: 'I take things apart to see how they work, then build them again.',
  role: 'Software engineer, Google Cloud VMware Engine networking',
  description:
    'Harshitha Upadhyayula: software engineer on Google Cloud VMware Engine networking. Take her laptop apart to find her work, projects, tech videos, dance and reading.',

  // The "Now" tag. Change this whenever your focus changes.
  now: {
    text: 'Learning GCVE networking from the inside, one packet at a time.',
    updated: '2026-11',
  },

  // Light or dark when a visitor has no saved preference: 'system' | 'light' | 'dark'
  defaultTheme: 'light' as 'system' | 'light' | 'dark',

  // The order parts are numbered in, and the order the "Next component" button follows.
  // Ids match the file names in content/parts/. Remove one to hide that room.
  partsOrder: ['screen', 'ram', 'speakers', 'cpu', 'ssd', 'keyboard', 'gpu', 'wifi', 'battery', 'trackpad'],

  // On phones the laptop becomes a phone. Same ten stories; these are the parts' phone names,
  // and the notes that would not make sense on a phone.
  phone: {
    names: { screen: 'Display', cpu: 'Chip', ssd: 'Storage', gpu: 'Camera', speakers: 'Speakers', ram: 'RAM', battery: 'Battery', keyboard: 'Sensors', wifi: 'Modem', trackpad: 'USB-C port' } as Record<string, string>,
    jokes: { keyboard: 'it notices the details, then writes them down.', trackpad: 'plug in here to reach me.', gpu: 'turns ideas into things you can watch.' } as Record<string, string>,
  },

  // How the index under the laptop groups the parts. A part left out of every group lands in a last "More" group.
  indexGroups: [
    { title: 'Who I am', note: 'A hello, the moments I keep, and dance.', parts: ['screen', 'ram', 'speakers'] },
    { title: 'What I build', note: 'Where I have worked, what I have made, and the research behind it.', parts: ['cpu', 'ssd', 'keyboard'] },
    { title: 'What I share', note: 'Videos and writing, the rooms I bring people into, and what I read.', parts: ['gpu', 'wifi', 'battery'] },
    { title: 'Say hello', note: 'The quickest way in.', parts: ['trackpad'] },
  ],

  links: {
    linkedin: 'https://www.linkedin.com/in/harshitha-upadhyayula',
    github: 'https://github.com/U-Harshitha', // from your resume
    instagram: '', // TODO(harshitha): your dance Instagram URL
    youtube: '', // TODO(harshitha): channel URL once it launches
    email: '', // TODO(harshitha): public contact email
    // NOTE: public/resume.pdf currently includes your phone number. Swap in a public version before deploying.
    resume: '/resume.pdf',
  },
};

export default site;
