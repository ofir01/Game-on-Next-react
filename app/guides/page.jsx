import fs from 'fs';
import path from 'path';
import GuidesDashboard from '../Component/GuidesClient/GuidesClient'; 

export default function GuidesPage() {
  let guides = [];

  try {
    const guidesDir = path.join(process.cwd(), 'public/guides');

    if (fs.existsSync(guidesDir)) {
      function getGuides(dir, relativePath = '') {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        let results = [];

        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results.push(...getGuides(fullPath, path.join(relativePath, entry.name)));
          } else if (entry.name.endsWith('.html')) {
            const fileName = entry.name.replace('.html', '');
            const category = relativePath ? relativePath.replace(/\\/g, '/') : 'כללי';
            
            const title = fileName
              .replace(/-/g, ' ')
              .replace(/^\d+-/, (match) => `${match.slice(0, -1)}. `);

            // בדיקה האם קיימת תמונה תואמת באותו שם (png, jpg, webp)
            let thumbnailUrl = null;
            const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
            for (const ext of imageExtensions) {
              const imgPath = fullPath.replace('.html', ext);
              if (fs.existsSync(imgPath)) {
                thumbnailUrl = `/guides/${category}/${fileName}${ext}`;
                break;
              }
            }

            results.push({
              id: fullPath,
              title,
              category,
              url: `/guides/${category}/${entry.name}`,
              thumbnailUrl // הכתובת של התמונה אם נמצאה
            });
          }
        }
        return results;
      }

      guides = getGuides(guidesDir);
    }
  } catch (error) {
    console.error('Error reading guides:', error);
  }

  return <GuidesDashboard initialGuides={guides} />;
}