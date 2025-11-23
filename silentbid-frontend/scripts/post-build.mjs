// Post-build script to create routes-manifest.json for Vercel
import * as fs from 'fs';
import * as path from 'path';

const outDir = path.join(process.cwd(), 'out');

if (fs.existsSync(outDir)) {
  const routesManifest = {
    version: 3,
    pages404: true,
    basePath: '',
    redirects: [],
    rewrites: [],
    headers: [],
    dynamicRoutes: [],
    staticRoutes: []
  };
  
  fs.writeFileSync(
    path.join(outDir, 'routes-manifest.json'),
    JSON.stringify(routesManifest, null, 2)
  );
  
  console.log('Created routes-manifest.json for Vercel');
}



