import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

const errors = [];

function findFiles(dir, pattern, exclude = []) {
  const files = [];
  const items = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    const relativePath = path.relative(process.cwd(), fullPath);
    
    if (exclude.some(ex => relativePath.includes(ex))) {
      continue;
    }
    
    if (item.isDirectory() && item.name !== 'node_modules' && item.name !== '.next') {
      files.push(...findFiles(fullPath, pattern, exclude));
    } else if (item.isFile() && pattern.test(item.name)) {
      files.push(fullPath);
    }
  }
  
  return files;
}

// Check for SSR/ISR/Edge functions
const appDir = path.join(process.cwd(), 'app');
if (fs.existsSync(appDir)) {
  const files = findFiles(appDir, /\.(ts|tsx|js|jsx)$/, ['node_modules', '.next']);
  
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const relativePath = path.relative(process.cwd(), file);
    
    // Check for getServerSideProps
    if (content.includes('getServerSideProps')) {
      errors.push(`❌ ${relativePath}: Found getServerSideProps (SSR not allowed)`);
    }
    
    // Check for getStaticProps with revalidate
    if (content.includes('getStaticProps') && content.includes('revalidate')) {
      errors.push(`❌ ${relativePath}: Found ISR (revalidate in getStaticProps)`);
    }
    
    // Check for route handlers
    if (relativePath.includes('/api/') || relativePath.includes('/route')) {
      errors.push(`❌ ${relativePath}: Found API route (not allowed for static export)`);
    }
    
    // Check for Edge runtime
    if (content.includes("export const runtime = 'edge'")) {
      errors.push(`❌ ${relativePath}: Found Edge runtime (not allowed)`);
    }
    
    // Check for server-only imports
    if (content.includes("'server-only'") || content.includes('"server-only"')) {
      errors.push(`❌ ${relativePath}: Found server-only import (not allowed)`);
    }
    
    // Check for next/headers
    if (content.includes("from 'next/headers'") || content.includes('from "next/headers"')) {
      errors.push(`❌ ${relativePath}: Found next/headers (not allowed)`);
    }
    
    // Check for cookies()
    if (content.includes('cookies()')) {
      errors.push(`❌ ${relativePath}: Found cookies() (not allowed)`);
    }
    
    // Check for dynamic = 'force-dynamic'
    if (content.includes("export const dynamic = 'force-dynamic'")) {
      errors.push(`❌ ${relativePath}: Found force-dynamic (not allowed)`);
    }
  }
  
  // Check for dynamic routes without generateStaticParams
  const dynamicRoutes = findFiles(appDir, /\[.*\]/, ['node_modules', '.next']);
  for (const route of dynamicRoutes) {
    const dir = path.dirname(route);
    const paramsFile = path.join(dir, 'page.tsx');
    const generateStaticParamsFile = path.join(dir, 'generateStaticParams.ts');
    
    if (fs.existsSync(paramsFile)) {
      // Check if generateStaticParams exists in page.tsx or in separate file
      const pageContent = fs.readFileSync(paramsFile, 'utf-8');
      const hasGenerateStaticParamsInPage = pageContent.includes('generateStaticParams');
      const hasGenerateStaticParamsFile = fs.existsSync(generateStaticParamsFile);
      
      if (!hasGenerateStaticParamsInPage && !hasGenerateStaticParamsFile) {
        errors.push(`❌ ${path.relative(process.cwd(), paramsFile)}: Dynamic route missing generateStaticParams (check page.tsx or generateStaticParams.ts)`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('\n❌ Static export check failed:\n');
  errors.forEach(err => console.error(err));
  console.error('\n');
  process.exit(1);
} else {
  console.log('✅ Static export check passed');
}


