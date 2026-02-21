export const mockData = {
  hero: {
    title: "Sometimes you just need to",
    highlight: "vent",
    description: "Irked is where we share our unfiltered thoughts, frustrations, and observations about the world around us. A space for honest expression and authentic voices.",
    cta: [
      { text: "Read Latest Posts", href: "#posts" },
      { text: "About the Blog", href: "#about" }
    ]
  },
  categories: [
    {
      id: 1,
      title: "Rants & Vents",
      description: "Unfiltered thoughts about the things that really get under our skin. From daily annoyances to bigger societal issues.",
      tags: ["Daily frustrations", "Social commentary", "Pet peeves", "Honest opinions"]
    },
    {
      id: 2,
      title: "Life Observations",
      description: "Random musings and observations about life, people, and the weird world we live in.",
      tags: ["Human behavior", "Everyday absurdities", "Life lessons", "Random thoughts"]
    },
    {
      id: 3,
      title: "Unpopular Opinions",
      description: "The thoughts that might be controversial but need to be said. No sugar-coating here.",
      tags: ["Contrarian views", "Uncomfortable truths", "Hot takes", "Devil's advocate"]
    },
    {
      id: 4,
      title: "Personal Stories",
      description: "Real experiences, struggles, and moments that shaped our perspective on things.",
      tags: ["Personal growth", "Life experiences", "Lessons learned", "Authentic moments"]
    }
  ],
  author: {
    name: "Alex Thompson",
    role: "Founder & Chief Ranter",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
    bio: "Started this blog after getting tired of keeping thoughts bottled up. Believes in honest conversation and isn't afraid to say what everyone else is thinking.",
    expertise: ["Social Commentary", "Daily Observations", "Contrarian Takes", "Personal Stories"],
    stats: [
      { label: "posts", value: 127 },
      { label: "comments", value: 2453 },
      { label: "coffees", value: 892 },
      { label: "rants", value: 73 }
    ]
  },
  contact: {
    title: "Let's talk",
    subtitle: "Have something on your mind? Want to contribute? Or just need to vent to someone who gets it?",
    sections: [
      {
        title: "Have a rant to share?",
        description: "Got something that's been bugging you? Want to contribute a guest post? We'd love to hear your thoughts.",
        cta: "Pitch your rant →"
      },
      {
        title: "Just want to chat?",
        description: "Agree with something we wrote? Disagree completely? Let's have a real conversation about it.",
        cta: "Start a discussion →"
      }
    ]
  },
  posts: [
    {
      id: 1,
      title: "The Absurdity of Small Talk",
      excerpt: "Why do we pretend to care about the weather when we meet someone?",
      category: "Life Observations",
      date: "2025-01-15",
      comments: 42
    },
    {
      id: 2,
      title: "Parking Etiquette Doesn't Exist",
      excerpt: "A deep dive into why people can't park between two lines.",
      category: "Rants & Vents",
      date: "2025-01-12",
      comments: 67
    },
    {
      id: 3,
      title: "Remote Work Is Overrated",
      excerpt: "Yes, I said it. Here's why the office isn't all bad.",
      category: "Unpopular Opinions",
      date: "2025-01-10",
      comments: 89
    }
  ]
};