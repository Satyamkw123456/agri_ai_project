const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../scratch/stitch_screens_desktop');
const targetMapping = {
  'modernized_homepage___desktop.html': '../src/app/page.tsx',
  'dashboard_overview___desktop.html': '../src/app/dashboard/page.tsx',
  'market_analytics___desktop.html': '../src/app/dashboard/market/page.tsx',
  'yield_roi_estimator___desktop.html': '../src/app/dashboard/yield/page.tsx',
  'weather_intelligence___desktop.html': '../src/app/dashboard/weather/page.tsx',
  'fertilizer_ai_advisor___desktop.html': '../src/app/dashboard/fertilizer/page.tsx',
  'crop_calendar___desktop.html': '../src/app/dashboard/calendar/page.tsx',
  'government_schemes___desktop.html': '../src/app/dashboard/schemes/page.tsx',
  'pest_risk_assessment___desktop.html': '../src/app/dashboard/pest/page.tsx'
};

function convertHtmlToJsx(html) {
  // 1. Extract <main> content
  let jsx;
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  if (mainMatch) {
    jsx = mainMatch[0];
  } else {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (!bodyMatch) return null;
    jsx = bodyMatch[1];
    
    // Remove header and footer
    jsx = jsx.replace(/<header[^>]*>([\s\S]*?)<\/header>/gi, '');
    jsx = jsx.replace(/<footer[^>]*>([\s\S]*?)<\/footer>/gi, '');
    
    // Remove script tags
    jsx = jsx.replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, '');
    
    // Wrap in main
    jsx = `<main className="min-h-screen bg-background">${jsx}</main>`;
  }

  // 2. class -> className
  jsx = jsx.replace(/class=/g, 'className=');

  // 3. style="background-image: url('...')" -> style={{ backgroundImage: "url('...')" }}
  jsx = jsx.replace(/style="background-image:\s*url\('([^']+)'\)[;]?"/g, 'style={{ backgroundImage: "url(\'$1\')" }}');
  jsx = jsx.replace(/style="background-color:\s*([^;"]+)[;]?"/g, 'style={{ backgroundColor: "$1" }}');
  jsx = jsx.replace(/style="([^"]+)"/g, (match, p1) => {
     // fallback for other styles, assuming simple single styles for now
     if (p1.includes('background-image')) return match;
     if (p1.includes('width:')) {
         let w = p1.replace('width:', '').trim().replace(';', '');
         return `style={{ width: '${w}' }}`;
     }
     return match;
  });

  // 4. Self close tags
  jsx = jsx.replace(/<img([^>]*[^/])>/g, '<img$1 />');
  jsx = jsx.replace(/<input([^>]*[^/])>/g, '<input$1 />');
  jsx = jsx.replace(/<br>/g, '<br />');
  jsx = jsx.replace(/<hr([^>]*)>/g, '<hr$1 />');

  // 5. HTML Comments -> JSX comments
  jsx = jsx.replace(/<!--([\s\S]*?)-->/g, '{/* $1 */}');

  // 6. SVG attributes
  jsx = jsx.replace(/stroke-width=/g, 'strokeWidth=');
  jsx = jsx.replace(/stroke-linecap=/g, 'strokeLinecap=');
  jsx = jsx.replace(/stroke-linejoin=/g, 'strokeLinejoin=');
  jsx = jsx.replace(/fill-rule=/g, 'fillRule=');
  jsx = jsx.replace(/clip-rule=/g, 'clipRule=');
  jsx = jsx.replace(/clip-path=/g, 'clipPath=');
  jsx = jsx.replace(/onclick=/g, 'onClick=');
  
  // 7. for= -> htmlFor=
  jsx = jsx.replace(/for=/g, 'htmlFor=');
  
  // 8. xmlns:xlink= -> xmlnsXlink=
  jsx = jsx.replace(/xmlns:xlink=/g, 'xmlnsXlink=');
  
  // 9. tabindex= -> tabIndex=
  jsx = jsx.replace(/tabindex=/g, 'tabIndex=');
  
  return jsx;
}

const template = (jsx) => `export default function Page() {
  return (
    ${jsx}
  );
}`;

if (!fs.existsSync(srcDir)) {
  console.error("Source directory does not exist.");
  process.exit(1);
}

const files = fs.readdirSync(srcDir);
files.forEach(file => {
  if (targetMapping[file]) {
    const srcPath = path.join(srcDir, file);
    const targetPath = path.join(__dirname, targetMapping[file]);
    
    console.log(`Processing ${file} -> ${targetMapping[file]}`);
    
    const htmlContent = fs.readFileSync(srcPath, 'utf8');
    const jsxContent = convertHtmlToJsx(htmlContent);
    
    if (jsxContent) {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, template(jsxContent), 'utf8');
      console.log(`  Success! Wrote to ${targetPath}`);
    } else {
      console.warn(`  Failed: Could not find <main> tag in ${file}`);
    }
  }
});
