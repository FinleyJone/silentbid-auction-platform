// Check if running on Vercel
if (process.env.VERCEL) {
  console.log('Running on Vercel, skipping genabi (ABI files already exist)');
  process.exit(0);
} else {
  console.log('Not on Vercel, running genabi...');
  process.exit(1); // Exit with error to trigger genabi
}



