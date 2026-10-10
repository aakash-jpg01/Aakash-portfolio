/**
 * Portfolio default content
 * This file is used when Firestore is offline or empty.
 */

const DEFAULT_PORTFOLIO_DATA = {
  sectionVisibility: {
    about: true,
    skills: true,
    projects: true,
    experience: true,
    achievements: true,
    education: true,
    certifications: true,
    contact: true
  },

  profile: {
    name: "Aakash Patil",
    fullName: "Patil Aakash Bhaskar",
    headline: "Computer science student",
    typingRoles: [
      "Computer science student",
      "Gen AI and cloud enthusiast",
      "Python and Flask developer"
    ],
    roleBio: "Computer science engineering student (B.E., 2023-2027), looking for an entry-level or internship role.",
    location: "Surat, Gujarat, India",
    email: "patilaakash0081@gmail.com",
    phone: "+91 7574971074",
    linkedin: "https://linkedin.com/in/aakash-patil-30b630301",
    github: "https://github.com/aakash-jpg01",
    resumeUrl: "assets/Aakash_Patil_Resume.pdf",
    avatarUrl: "",
    initials: "AP"
  },

  about: {
    summary: "Motivated computer science student who wants to use programming and problem-solving skills in real projects, and keeps learning new technologies.",
    quickFacts: [
      { label: "Location", value: "Surat, Gujarat", icon: "map-pin" },
      { label: "Education", value: "B.E. CSE, SNPIT", icon: "graduation-cap" },
      { label: "Grades", value: "CGPA 9.20", icon: "award" },
      { label: "Interests", value: "Gen AI, cloud, web development", icon: "sparkles" }
    ]
  },

  skills: [
    {
      category: "Languages",
      icon: "code",
      items: ["Python", "C", "Java"]
    },
    {
      category: "Web development",
      icon: "globe",
      items: ["HTML", "CSS", "JavaScript", "PHP"]
    },
    {
      category: "Frameworks and APIs",
      icon: "cpu",
      items: ["Flask"]
    },
    {
      category: "Databases",
      icon: "database",
      items: ["MySQL", "MongoDB"]
    },
    {
      category: "Tools and platforms",
      icon: "tool",
      items: ["GitHub", "VS Code", "XAMPP", "Google Colab"]
    },
    {
      category: "Core subjects",
      icon: "book-open",
      items: ["Data structures and algorithms", "OOP", "DBMS", "Operating systems"]
    },
    {
      category: "People skills",
      icon: "users",
      items: ["Leadership", "Time management", "Adaptability", "Problem solving and critical thinking"]
    }
  ],

  projects: [
    {
      id: "meridian",
      title: "Meridian – Enterprise AI Workspace",
      categories: ["Web", "AI"],
      featured: true,
      description: "A full-stack, multi-user AI chat application built as a team project in the IBM SkillsBuild internship.",
      tech: ["Python", "Flask", "Google Gemini API", "MySQL", "JavaScript"],
      githubUrl: "",
      liveUrl: ""
    },
    {
      id: "pdf-summarizer",
      title: "PDF Summarizer",
      categories: ["Web", "AI"],
      featured: false,
      description: "A web app that creates short summaries from uploaded PDF files. Flask backend handles file processing and summary generation. Frontend is HTML, CSS, and JavaScript.",
      tech: ["Python", "Flask", "HTML", "CSS", "JavaScript"],
      githubUrl: "",
      liveUrl: ""
    },
    {
      id: "ignis-guard",
      title: "Ignis Guard – Smart IoT-Based Fire Alert System",
      categories: ["IoT"],
      featured: false,
      description: "Detects fire using flame and smoke sensors connected to a microcontroller. Gives real-time monitoring and alerts. A low-cost safety solution for small spaces.",
      tech: ["IoT", "Sensors", "Microcontroller"],
      githubUrl: "",
      liveUrl: ""
    },
    {
      id: "ice-cream-shop",
      title: "Ice Cream Shop Feedback Portal",
      categories: ["Web"],
      featured: false,
      description: "A web portal to collect and manage customer feedback with rating and review forms. Data is stored and organized for analysis.",
      tech: ["HTML", "CSS", "JavaScript", "PHP", "MySQL"],
      githubUrl: "",
      liveUrl: ""
    }
  ],

  experience: [
    {
      id: "ibm-internship",
      role: "Team leader intern",
      organization: "AICTE | IBM SkillsBuild Gen AI and Cloud Computing Internship (via BharatCares)",
      duration: "6 weeks",
      highlights: [
        "Led a six-member team \"THE ENGINEER'S\" (Team ID: IBMBH04026)",
        "Built Meridian, a full-stack multi-user Enterprise AI Workspace chat app",
        "Used Python (Flask), Google Gemini API, MySQL, and a JavaScript frontend"
      ]
    },
    {
      id: "smartbridge-internship",
      role: "Intern",
      organization: "SmartBridge Educational Pvt. Ltd",
      duration: "2 weeks",
      highlights: [
        "Completed the Generative AI internship",
        "Completed ServiceNow AI Foundation, Vibe Coding, and Acquiring Data modules",
        "Earned Google Cloud Skill Boost badges by completing 5 beginner Generative AI labs"
      ]
    }
  ],

  achievements: [
    {
      id: "gcp-skill-badges",
      title: "Google Cloud Skill Boost Badges",
      description: "Completed 5 beginner Generative AI labs on Google Cloud Skill Boost, learning prompt workflows and basic Gen AI concepts.",
      date: "2024",
      category: "Certification",
      link: "",
      imageUrl: ""
    },
    {
      id: "ibm-team-lead",
      title: "Team Leader – IBM SkillsBuild Internship",
      description: "Selected to lead team 'THE ENGINEER'S' (Team ID: IBMBH04026) to build Meridian, an AI chat app with Gemini API and Flask.",
      date: "2024",
      category: "Award",
      link: "",
      imageUrl: ""
    }
  ],

  education: [
    {
      id: "be-cse",
      degree: "B.E. — Computer Science and Engineering",
      institution: "S. N. Patel Institute of Technology (SNPIT)",
      duration: "2023 – 2027",
      grade: "CGPA: 9.20 | CPI: 8.79"
    },
    {
      id: "hsc",
      degree: "Higher Secondary Certificate (H.S.C.)",
      institution: "Gujarat Secondary and Higher Secondary Education Board (GSEB)",
      duration: "2023",
      grade: "72.16%"
    },
    {
      id: "ssc",
      degree: "Secondary School Certificate (S.S.C.)",
      institution: "Gujarat Secondary and Higher Secondary Education Board (GSEB)",
      duration: "2021",
      grade: "92.16%"
    }
  ],

  certifications: [
    {
      id: "cert-azure-fund",
      title: "Microsoft Azure Fundamentals",
      issuer: "Microsoft",
      date: "",
      imageUrl: "",
      verifyUrl: "",
      icon: "cloud"
    },
    {
      id: "cert-azure-data",
      title: "Microsoft Azure Data Fundamentals",
      issuer: "Microsoft",
      date: "",
      imageUrl: "",
      verifyUrl: "",
      icon: "database"
    },
    {
      id: "cert-oracle-cloud",
      title: "Oracle Cloud Infrastructure",
      issuer: "Oracle",
      date: "",
      imageUrl: "",
      verifyUrl: "",
      icon: "server"
    },
    {
      id: "cert-ibm-genai",
      title: "IBM SkillsBuild Gen AI & Cloud Computing",
      issuer: "IBM SkillsBuild",
      date: "",
      imageUrl: "",
      verifyUrl: "",
      icon: "cpu"
    }
  ],

  customSections: [],

  contact: {
    availabilityMessage: "I am looking for internships and entry-level jobs. Send me a message.",
    email: "patilaakash0081@gmail.com",
    phone: "+91 7574971074",
    location: "Surat, Gujarat, India"
  }
};

// Export to window for vanilla JS accessibility
if (typeof window !== "undefined") {
  window.DEFAULT_PORTFOLIO_DATA = DEFAULT_PORTFOLIO_DATA;
}
