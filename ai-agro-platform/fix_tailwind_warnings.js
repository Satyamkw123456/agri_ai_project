
const fs = require("fs");
const path = require("path");

const files = [
  "src/app/dashboard/calendar/page.tsx",
  "src/app/dashboard/crop-ai/page.tsx",
  "src/app/dashboard/fertilizer/page.tsx",
  "src/app/dashboard/market/page.tsx",
  "src/app/dashboard/page.tsx",
  "src/app/dashboard/pest/page.tsx",
  "src/app/dashboard/schemes/page.tsx",
  "src/app/dashboard/weather/page.tsx",
  "src/app/globals.css",
  "src/app/layout.tsx",
  "src/app/login/page.tsx",
  "src/app/page.tsx",
  "src/app/register/page.tsx",
  "src/components/dashboard/Sidebar.tsx",
  "src/components/layout/Footer.tsx"
];

files.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (!fs.existsSync(filePath)) return;

  let content = fs.readFileSync(filePath, "utf-8");
  const original = content;

  // Replacements
  content = content.replace(/\bflex-grow\b/g, "grow");
  content = content.replace(/\brounded-\[12px\]\b/g, "rounded-xl");
  content = content.replace(/\brounded-\[24px\]\b/g, "rounded-2xl");
  content = content.replace(/\bp-\[24px\]\b/g, "p-lg");
  content = content.replace(/\bflex-shrink-0\b/g, "shrink-0");
  content = content.replace(/\bbg-gradient-to-br\b/g, "bg-linear-to-br");
  content = content.replace(/\bbg-gradient-to-b\b/g, "bg-linear-to-b");
  content = content.replace(/\bbg-\[var\(--neu-surface\)\]\b/g, "bg-(--neu-surface)");
  content = content.replace(/\btext-\[\#f38c42\]\b/g, "text-on-tertiary-container");
  content = content.replace(/\bz-\[1\]\b/g, "z-1");
  content = content.replace(/\bmin-w-\[24px\]\b/g, "min-w-lg");
  content = content.replace(/\bbackdrop-blur-\[40px\]\b/g, "backdrop-blur-2xl");
  
  // Conflicting classes
  // "hidden md:flex" -> if there is a "flex hidden md:flex", remove the first flex or hidden
  // Specifically: crop-ai line 230
  // register line 139
  // Lets just be careful with those.

  if (content !== original) {
    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`Updated ${file}`);
  }
});

