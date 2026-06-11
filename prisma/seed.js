/**
 * Database Seeder — adds 20 sample opportunities
 * Run: node prisma/seed.js
 */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

const opportunities = [
  { title:"Frontend SDE Intern", company:"Swiggy", category:"Internship", domain:"Web Dev", mode:"Remote", pay:"₹15,000/mo", deadline:new Date("2026-06-28"), location:"Bangalore", source:"Internshala", sourceUrl:"https://internshala.com", description:"Build React/Next.js features for 100M+ users.", featured:true, tags:["React","Next.js","TypeScript"], logo:"🛵", platform:"is" },
  { title:"Data Science Intern", company:"Zepto", category:"Internship", domain:"AI/ML", mode:"Hybrid", pay:"₹20,000/mo", deadline:new Date("2026-07-10"), location:"Mumbai", source:"LinkedIn", sourceUrl:"https://linkedin.com/jobs", description:"Build ML models for demand forecasting.", featured:false, tags:["Python","ML","Pandas"], logo:"⚡", platform:"li" },
  { title:"Backend Engineer Intern", company:"Razorpay", category:"Internship", domain:"Backend", mode:"Remote", pay:"₹25,000/mo", deadline:new Date("2026-07-15"), location:"Bangalore", source:"Internshala", sourceUrl:"https://internshala.com", description:"Scale payment APIs at crore-level transactions.", featured:false, tags:["Node.js","Go","PostgreSQL"], logo:"💳", platform:"is" },
  { title:"ML Research Intern", company:"Microsoft India", category:"Internship", domain:"AI/ML", mode:"Offline", pay:"₹30,000/mo", deadline:new Date("2026-06-20"), location:"Hyderabad", source:"LinkedIn", sourceUrl:"https://linkedin.com/jobs", description:"Research LLMs at Microsoft Research India.", featured:true, tags:["PyTorch","NLP","LLMs"], logo:"🪟", platform:"li" },
  { title:"HackIndia 2026", company:"MLH × Unstop", category:"Hackathon", domain:"All Domains", mode:"Hybrid", pay:"₹5,00,000 prize", deadline:new Date("2026-06-18"), location:"Delhi NCR", source:"Unstop", sourceUrl:"https://unstop.com", description:"India's largest student hackathon. 48-hour sprint.", featured:true, tags:["AI","Web3","HealthTech"], logo:"💻", platform:"un" },
  { title:"ETHIndia 2026", company:"Devfolio × EF", category:"Hackathon", domain:"Web3", mode:"Offline", pay:"$50,000 USD prize", deadline:new Date("2026-07-25"), location:"Bangalore", source:"Devfolio", sourceUrl:"https://devfolio.co", description:"Asia's biggest Ethereum hackathon.", featured:false, tags:["Ethereum","DeFi","ZK"], logo:"🔷", platform:"df" },
  { title:"LeetCode Weekly #456", company:"LeetCode", category:"Contest", domain:"DSA", mode:"Online", pay:"Rating boost", deadline:new Date("2026-06-15"), location:"Online", source:"LeetCode", sourceUrl:"https://leetcode.com/contest", description:"Weekly 90-min contest, 4 problems.", featured:false, tags:["DSA","Algorithms"], logo:"🟠", platform:"lt" },
  { title:"Codeforces Round #955", company:"Codeforces", category:"Contest", domain:"DSA", mode:"Online", pay:"Rating + rank", deadline:new Date("2026-06-13"), location:"Online", source:"Codeforces", sourceUrl:"https://codeforces.com", description:"Div 2 round for 1200-1900 rated coders.", featured:false, tags:["C++","DP","Graphs"], logo:"🔵", platform:"cf" },
  { title:"Google Generation Scholarship", company:"Google", category:"Scholarship", domain:"CS", mode:"Online", pay:"₹75,000", deadline:new Date("2026-07-31"), location:"India", source:"Google", sourceUrl:"https://buildyourfuture.withgoogle.com", description:"Scholarship for outstanding CS students.", featured:true, tags:["Merit","Leadership","CS"], logo:"🎁", platform:"gc" },
  { title:"System Design Workshop", company:"Scaler Academy", category:"Workshop", domain:"Backend", mode:"Online", pay:"Free", deadline:new Date("2026-07-05"), location:"Online", source:"Scaler", sourceUrl:"https://scaler.com", description:"System design fundamentals for SDE interviews.", featured:true, tags:["System Design","Scalability"], logo:"🏗️", platform:"co" },
];

async function main() {
  console.log("🌱 Seeding database...");

  // Create demo user
  const hashedPwd = await bcrypt.hash("Demo@1234", 12);
  const user = await prisma.user.upsert({
    where:  { email: "demo@campus.in" },
    update: {},
    create: {
      email:    "demo@campus.in",
      password: hashedPwd,
      name:     "Aryan Raj",
      college:  "Sharda University",
      branch:   "Computer Science",
      year:     "3rd Year",
      cgpa:     "8.7",
      enrollNo: "2023519348",
      bio:      "CSE student passionate about AI/ML and Web3.",
      linkedin: "linkedin.com/in/aryanraj",
      github:   "github.com/aryanraj",
    }
  });
  console.log("✅ Demo user created:", user.email);

  // Create opportunities
  for (const opp of opportunities) {
    await prisma.opportunity.upsert({
      where:  { id: opp.title.replace(/\s+/g, "-").toLowerCase() },
      update: opp,
      create: { id: opp.title.replace(/\s+/g, "-").toLowerCase(), ...opp }
    });
  }
  console.log(`✅ ${opportunities.length} opportunities seeded!`);
  console.log("\n🎉 Database seeded successfully!");
  console.log("   Demo login: demo@campus.in / Demo@1234");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
