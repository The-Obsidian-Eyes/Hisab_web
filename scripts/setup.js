#!/usr/bin/env node

/**
 * Setup script for Hisab application
 * This script will:
 * 1. Check if MongoDB is running
 * 2. Install dependencies
 * 3. Create environment files
 * 4. Seed initial data
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const checkMongoDB = () => {
  return new Promise((resolve, reject) => {
    exec('mongod --version', (error, stdout, stderr) => {
      if (error) {
        console.log('❌ MongoDB not found. Please install MongoDB first.');
        console.log('   Download: https://www.mongodb.com/try/download/community');
        reject(error);
      } else {
        console.log('✅ MongoDB is installed');
        resolve();
      }
    });
  });
};

const installDependencies = () => {
  return new Promise((resolve, reject) => {
    console.log('📦 Installing dependencies...');
    exec('npm run install:all', { cwd: path.join(__dirname, '..') }, (error, stdout, stderr) => {
      if (error) {
        console.log('❌ Failed to install dependencies');
        reject(error);
      } else {
        console.log('✅ Dependencies installed');
        resolve();
      }
    });
  });
};

const createEnvFile = () => {
  const envPath = path.join(__dirname, '..', 'server', '.env');
  const envExamplePath = path.join(__dirname, '..', 'server', '.env.example');
  
  if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
    fs.copyFileSync(envExamplePath, envPath);
    console.log('✅ Created .env file from .env.example');
  } else if (fs.existsSync(envPath)) {
    console.log('✅ .env file already exists');
  }
};

const seedData = () => {
  return new Promise((resolve, reject) => {
    console.log('🌱 Seeding initial data...');
    exec('npm run seed', { cwd: path.join(__dirname, '..', 'server') }, (error, stdout, stderr) => {
      if (error) {
        console.log('⚠️  Failed to seed data. You can run "npm run seed" manually later.');
        console.log('   Make sure MongoDB is running first.');
        resolve(); // Don't reject, as this is optional
      } else {
        console.log('✅ Initial data seeded');
        resolve();
      }
    });
  });
};

const setup = async () => {
  console.log('🚀 Setting up Hisab application...\n');
  
  try {
    await checkMongoDB();
    await installDependencies();
    createEnvFile();
    await seedData();
    
    console.log('\n✅ Setup completed successfully!');
    console.log('\n🎉 You can now start the application:');
    console.log('   npm run dev');
    console.log('\n📝 Default login credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    
  } catch (error) {
    console.log('\n❌ Setup failed:', error.message);
    process.exit(1);
  }
};

setup();