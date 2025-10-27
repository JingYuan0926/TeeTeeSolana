import React, { useEffect, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';

const Dashboard = ({ tokenBalance, aiChat, onClose, isSubscribed, daysRemaining }) => {
  const dashboardRef = useRef(null);
  const { publicKey } = useWallet();
  
  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dashboardRef.current && !dashboardRef.current.contains(event.target)) {
        onClose();
      }
    };
    
    // Add event listener
    document.addEventListener("mousedown", handleClickOutside);
    
    // Cleanup event listener
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);
  
  return (
    <div ref={dashboardRef} className="flex flex-col w-full space-y-4 pb-4">
      {/* User Profile Section */}
      <div className="p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <div>
            <h3 className="font-medium text-black">Wallet</h3>
            <p className="text-xs text-gray-700 truncate w-48">
              {publicKey ? `${publicKey.toString().slice(0, 4)}...${publicKey.toString().slice(-4)}` : "Not connected"}
            </p>
          </div>
        </div>
      </div>

      {/* Subscription Statistics */}
      <div className="p-4">
        <h2 className="text-lg font-semibold mb-3 text-black">Your Subscription</h2>
        
        <div className="space-y-4">
          {/* Subscription Status */}
          <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
            <div>
              <h3 className="text-sm font-medium text-black">Status</h3>
              <p className="text-xs text-gray-700">Current subscription state</p>
            </div>
            <div className={`text-sm font-bold ${isSubscribed ? 'text-green-600' : 'text-orange-600'}`}>
              {isSubscribed ? '✓ Active' : 'Inactive'}
            </div>
          </div>
          
          {/* Days Remaining */}
          {isSubscribed && (
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <div>
                <h3 className="text-sm font-medium text-black">Days Remaining</h3>
                <p className="text-xs text-gray-700">Until renewal needed</p>
              </div>
              <div className="text-xl font-bold text-black">{daysRemaining || 0}</div>
            </div>
          )}
          
          {/* Chat Usage */}
          <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
            <div>
              <h3 className="text-sm font-medium text-black">Messages Today</h3>
              <p className="text-xs text-gray-700">Unlimited with subscription</p>
            </div>
            <div className="text-xl font-bold text-black">∞</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 