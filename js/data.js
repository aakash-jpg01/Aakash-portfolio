/**
 * Portfolio Default Content
 * This file acts as the primary data fallback when Firestore is offline,
 * empty, or still being configured.
 */

const DEFAULT_PORTFOLIO_DATA = {
  profile: {
    name: "Aakash Patil",
    fullName: "Patil Aakash Bhaskar",
    headline: "Computer Science Engineering Student",
    typingRoles: [
      "Computer Science Student",
      "Gen AI & Cloud Enthusiast",
      "Python & Flask Developer"
    ],
    roleBio: "Computer Science Engineering student (B.E., 2023-2027), looking for an entry-level / internship role",
    location: "Surat, Gujarat, India",
    email: "patilaakash0081@gmail.com",
    phone: "+91 7574971074",
    linkedin: "https://linkedin.com/in/aakash-patil-30b630301",
    github: "https://github.com/aakash-jpg01",
    resumeUrl: "assets/Aakash_Patil_Resume.pdf",
    avatarUrl: "assets/profile.jpg",
    initials: "AP"
  },

  about: {
    summary: "Motivated Computer Science student who wants to use programming and problem-solving skills in real-world projects, and keeps learning new technologies.",
    quickFacts: [
      { label: "Location", value: "Surat, Gujarat", icon: "map-pin" },
      { label: "Education", value: "B.E. CSE, SNPIT", icon: "graduation-cap" },
      { label: "Academic Standing", value: "CGPA 9.20", icon: "award" },
      { label: "Focus Areas", value: "Gen AI, Cloud & Web", icon: "sparkles" }
    ]
  },

  skills: [
    {
      category: "Languages",
      icon: "code",
      items: ["Python", "C", "Java"]
    },
    {
      category: "Web Development",
      icon: "globe",
      items: ["HTML", "CSS", "JavaScript", "PHP"]
    },
    {
      category: "Frameworks & APIs",
      icon: "cpu",
      items: ["Flask"]
    },
    {
      category: "Databases",
      icon: "database",
      items: ["MySQL", "MongoDB"]
    },
    {
      category: "Tools & Platforms",
      icon: "tool",
      items: ["GitHub", "VS Code", "XAMPP", "Google Colab"]
    },
    {
      category: "Core Concepts",
      icon: "book-open",
      items: ["Data Structures & Algorithms", "OOP", "DBMS", "Operating Systems"]
    },
    {
      category: "Soft Skills",
      icon: "users",
      items: ["Leadership", "Time Management", "Adaptability", "Problem Solving & Critical Thinking"]
    }
  ],

  projects: [
    {
      id: "meridian",
      title: "Meridian – Enterprise AI Workspace",
      category: "AI",
      featured: true,
      description: "A full-stack, multi-user AI chat application built as a team project in the IBM SkillsBuild internship.",
      tech: ["Python", "Flask", "Google Gemini API", "MySQL", "JavaScript"],
      githubUrl: "#",
      liveUrl: "#"
    },
    {
      id: "pdf-summarizer",
      title: "PDF Summarizer",
      category: "AI",
      featured: false,
      description: "A web app that creates short summaries from uploaded PDF files. Flask backend handles file processing and summary generation. Frontend is HTML, CSS, and JavaScript.",
      tech: ["Python", "Flask", "HTML", "CSS", "JavaScript"],
      githubUrl: "#",
      liveUrl: "#"
    },
    {
      id: "ignis-guard",
      title: "Ignis Guard – Smart IoT-Based Fire Alert System",
      category: "IoT",
      featured: false,
      description: "Detects fire using flame and smoke sensors connected to a microcontroller. Gives real-time monitoring and alerts. A low-cost safety solution for small spaces.",
      tech: ["IoT", "Sensors", "Microcontroller"],
      githubUrl: "#",
      liveUrl: "#"
    },
    {
      id: "ice-cream-shop",
      title: "Ice Cream Shop Feedback Portal",
      category: "Web",
      featured: false,
      description: "A web portal to collect and manage customer feedback with rating and review forms. Data is stored and organized for analysis.",
      tech: ["HTML", "CSS", "JavaScript", "PHP", "MySQL"],
      githubUrl: "#",
      liveUrl: "#"
    }
  ],

  experience: [
    {
      id: "ibm-internship",
      role: "Team Leader Intern",
      organization: "AICTE | IBM SkillsBuild Gen AI & Cloud Computing Internship (via BharatCares)",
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
        "Completed the Generative AI Internship",
        "Completed ServiceNow AI Foundation, Vibe Coding, and Acquiring Data modules",
        "Earned Google Cloud Skill Boost badges by completing 5 beginner Generative AI labs"
      ]
    }
  ],

  achievements: [
    {
      id: "gcp-skill-badges",
      title: "Google Cloud Skill Boost Badges",
      description: "Completed 5 beginner Generative AI labs on Google Cloud Skill Boost platform, mastering foundational Gen AI concepts and model prompt workflows.",
      date: "2024",
      category: "Certification",
      link: "",
      imageUrl: ""
    },
    {
      id: "ibm-team-lead",
      title: "Team Leader – IBM SkillsBuild Internship",
      description: "Selected to lead team 'THE ENGINEER'S' (Team ID: IBMBH04026) to architect and deliver Meridian, an enterprise AI chatbot utilizing Gemini API and Flask.",
      date: "2024",
      category: "Award",
      link: "",
      imageUrl: ""
    }
  ],

  education: [
    {
      id: "be-cse",
      degree: "B.E. — Computer Science & Engineering",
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
      title: "Microsoft Azure Fundamentals",
      issuer: "Microsoft",
      icon: "cloud"
    },
    {
      title: "Microsoft Azure Data Fundamentals",
      issuer: "Microsoft",
      icon: "database"
    },
    {
      title: "Oracle Cloud Infrastructure",
      issuer: "Oracle",
      icon: "server"
    },
    {
      title: "IBM SkillsBuild Gen AI & Cloud Computing",
      issuer: "IBM SkillsBuild",
      icon: "cpu"
    }
  ],

  contact: {
    availabilityMessage: "Open to internships and entry-level roles. Let's connect!",
    email: "patilaakash0081@gmail.com",
    phone: "+91 7574971074",
    location: "Surat, Gujarat, India"
  }
};

// Export to window for vanilla JS accessibility
if (typeof window !== "undefined") {
  window.DEFAULT_PORTFOLIO_DATA = DEFAULT_PORTFOLIO_DATA;
}
