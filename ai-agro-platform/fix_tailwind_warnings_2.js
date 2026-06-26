
const fs = require("fs");
const path = require("path");

const files = [
  "src/app/dashboard/calendar/page.tsx",
  "src/app/dashboard/market/page.tsx",
  "src/app/dashboard/pest/page.tsx",
  "src/app/dashboard/schemes/page.tsx",
  "src/app/dashboard/weather/page.tsx",
  "src/app/page.tsx",
  "src/components/dashboard/Sidebar.tsx"
];

files.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (!fs.existsSync(filePath)) return;

  let content = fs.readFileSync(filePath, "utf-8");
  const original = content;

  // Use simple replace with global flag, no regex boundaries on brackets
  content = content.replace(/flex-grow/g, "grow");
  content = content.replace(/rounded-\[12px\]/g, "rounded-xl");
  content = content.replace(/rounded-\[24px\]/g, "rounded-2xl");
  content = content.replace(/p-\[24px\]/g, "p-lg");
  content = content.replace(/flex-shrink-0/g, "shrink-0");
  content = content.replace(/bg-gradient-to-br/g, "bg-linear-to-br");
  content = content.replace(/bg-gradient-to-b/g, "bg-linear-to-b");
  content = content.replace(/text-\[\#f38c42\]/g, "text-on-tertiary-container");
  content = content.replace(/min-w-\[24px\]/g, "min-w-lg");
  
  if (content !== original) {
    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`Updated ${file}`);
  }
});

