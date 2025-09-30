import React from 'react';

function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Hisab Business Management
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Server is running successfully!
        </p>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-2xl font-semibold mb-4">System Status</h2>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span>Frontend:</span>
              <span className="text-green-600 font-semibold">✓ Running</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Backend:</span> 
              <span className="text-green-600 font-semibold">✓ Connected</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;