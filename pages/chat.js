import { useState, useEffect } from 'react';
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { Select, SelectItem } from "@heroui/select";
import { useAIChat } from '../hooks/useAIChat';
import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction } from "@solana/web3.js";
import { useWallet } from '@solana/wallet-adapter-react';
import Dashboard from '../components/Dashboard';
import OpenAI from 'openai';

const SOLANA_RPC_URL = "https://api.devnet.solana.com";
const SUBSCRIPTION_PROGRAM_ID = "8vB5vwjvaqi3ZTRnzzQcw8MifMhbE4EJgnKfGfFNkH44";
const SUBSCRIPTION_AMOUNT = 0.001; // SOL

// Initialize OpenAI client with RedPill
const client = new OpenAI({
  apiKey: 'sk-GRX3JvYe3pP0iwqQP64CwMkcgJxFwy0c1zRmWmn5nagoxQpz',
  baseURL: 'https://api.redpill.ai/v1',
  dangerouslyAllowBrowser: true // Allow client-side usage
});

export default function Chat() {
  const [selectedModel, setSelectedModel] = useState(null); 
  const [showDashboard, setShowDashboard] = useState(false);
  const [showTokens, setShowTokens] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState("");
  const [showSubscribePrompt, setShowSubscribePrompt] = useState(false);
  
  const { publicKey, connected, signTransaction } = useWallet();
  const [connection, setConnection] = useState(null);
  
  // Initialize Solana connection
  useEffect(() => {
    const conn = new Connection(SOLANA_RPC_URL, "confirmed");
    setConnection(conn);
  }, []);
  
  // Check subscription status when wallet connects
  useEffect(() => {
    if (publicKey && connection) {
      checkSubscription(publicKey);
    }
  }, [publicKey, connection]);
  
  const aiChat = useAIChat({ tokenBalance: 0, isConnected: connected });
  
  // Check if user has an active subscription
  const checkSubscription = async (userPublicKey) => {
    if (!connection) return;
    
    try {
      const programId = new PublicKey(SUBSCRIPTION_PROGRAM_ID);
      
      // Derive subscription PDA (v2 for new structure)
      const [subscriptionPda] = await PublicKey.findProgramAddress(
        [Buffer.from("subscription_v2"), userPublicKey.toBuffer()],
        programId
      );

      // Check if subscription account exists and read data
      const accountInfo = await connection.getAccountInfo(subscriptionPda);
      
      if (accountInfo && accountInfo.data.length >= 48) {
        // Parse subscription data: user (32 bytes) + expires_at (8 bytes)
        const expiresAtBytes = accountInfo.data.slice(40, 48);
        const expiresAtTimestamp = Number(
          new DataView(expiresAtBytes.buffer, expiresAtBytes.byteOffset).getBigInt64(0, true)
        );
        
        const now = Math.floor(Date.now() / 1000);
        const isActive = expiresAtTimestamp > now;
        const daysLeft = Math.max(0, Math.ceil((expiresAtTimestamp - now) / (24 * 60 * 60)));
        
        setExpiresAt(expiresAtTimestamp);
        setDaysRemaining(daysLeft);
        setIsSubscribed(isActive);
      } else {
        setIsSubscribed(false);
        setExpiresAt(null);
        setDaysRemaining(0);
      }
    } catch (error) {
      console.error("Error checking subscription:", error);
      setIsSubscribed(false);
      setExpiresAt(null);
      setDaysRemaining(0);
    }
  };
  
  // Subscribe to Solana program
  const subscribe = async () => {
    if (!publicKey || !connection || !signTransaction) {
      alert("Please connect your Phantom wallet first");
      return;
    }
    
    setSubError("");
    setSubLoading(true);
    
    try {
      const programId = new PublicKey(SUBSCRIPTION_PROGRAM_ID);

      // Derive PDAs (v2 for new structure)
      const [subscriptionPda] = await PublicKey.findProgramAddress(
        [Buffer.from("subscription_v2"), publicKey.toBuffer()],
        programId
      );

      const [vaultPda] = await PublicKey.findProgramAddress(
        [Buffer.from("vault")],
        programId
      );

      console.log("Subscribing with:", {
        programId: programId.toString(),
        user: publicKey.toString(),
        subscriptionPda: subscriptionPda.toString(),
        vaultPda: vaultPda.toString()
      });

      // Create subscribe instruction with proper Anchor discriminator
      const instructionData = Buffer.from([
        0xfe, 0x1c, 0xbf, 0x8a, 0x9c, 0xb3, 0xb7, 0x35 // subscribe discriminator
      ]);

      const instruction = new TransactionInstruction({
        keys: [
          { pubkey: subscriptionPda, isSigner: false, isWritable: true },
          { pubkey: publicKey, isSigner: true, isWritable: true },
          { pubkey: vaultPda, isSigner: false, isWritable: true },
          { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
        ],
        programId: programId,
        data: instructionData
      });

      // Build transaction
      const transaction = new Transaction();
      transaction.add(instruction);
      
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      // Sign transaction
      const signedTransaction = await signTransaction(transaction);
      console.log("Transaction signed");

      // Send the signed transaction
      const signature = await connection.sendRawTransaction(signedTransaction.serialize(), {
        skipPreflight: false,
        preflightCommitment: "confirmed"
      });
      console.log("Transaction sent:", signature);

      // Wait for confirmation
      const confirmation = await connection.confirmTransaction({
        signature,
        blockhash,
        lastValidBlockHeight
      }, "confirmed");

      if (confirmation.value.err) {
        throw new Error("Transaction failed: " + JSON.stringify(confirmation.value.err));
      }

      console.log("Subscription successful!");

      // Refresh subscription status
      await checkSubscription(publicKey);
      setShowSubscribePrompt(false);
      
      alert(isSubscribed 
        ? "Subscription renewed! Added 30 more days." 
        : "Successfully subscribed for 30 days!");
    } catch (e) {
      console.error("Subscription error:", e);
      setSubError(e?.message || "Failed to subscribe");
    } finally {
      setSubLoading(false);
    }
  };

  // Adding a style block to handle hiding scrollbars globally
  useEffect(() => {
    // Create a style element
    const style = document.createElement('style');
    // Add CSS to hide scrollbars while keeping scroll functionality
    style.textContent = `
      html, body {
        overflow: hidden;
        height: 100%;
        width: 100%;
      }
      /* Hide scrollbar for Chrome, Safari and Opera */
      ::-webkit-scrollbar {
        display: none;
      }
      /* Hide scrollbar for IE, Edge and Firefox */
      * {
        -ms-overflow-style: none;  /* IE and Edge */
        scrollbar-width: none;  /* Firefox */
      }
    `;
    // Append the style element to the head
    document.head.appendChild(style);

    // Clean up function
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Handle model change
  const handleModelChange = (e) => {
    setSelectedModel(e.target.value);
  };

  // Toggle dashboard visibility
  const toggleDashboard = () => {
    setShowDashboard(!showDashboard);
    setShowTokens(false); // Close tokens if open
  };

  // Toggle tokens visibility
  const toggleTokens = () => {
    setShowTokens(!showTokens);
    setShowDashboard(false); // Close dashboard if open
  };

  // Update the generateResponse function to check subscription
  const generateResponse = async () => {
    if (!aiChat.inputText.trim()) return;
    if (!selectedModel) {
      alert("Please select a model before sending a message");
      return;
    }
    
    // Check if user has an active subscription
    if (!isSubscribed) {
      setShowSubscribePrompt(true);
      return;
    }
    
    try {
      // Store the user input before adding to messages
      const userInput = aiChat.inputText;
      
      // Add user message to chat
      aiChat.addMessage("user", userInput);
      
      // Clear input using the hook's handleInputChange method
      const emptyEvent = { target: { value: "" } };
      aiChat.handleInputChange(emptyEvent);
      
      // STEP 1: Fetch attestation quote BEFORE API call
      console.log("🔐 STEP 1: Fetching attestation quote before API call...");
      try {
        const attestResponse = await fetch('/api/attestation');
        const attestData = await attestResponse.json();
        
        if (attestData.success && attestData.quote) {
          const quote = attestData.quote;
          console.log("✅ Pre-API Attestation quote received (length:", quote.length, ")");
          
          // Add attestation message with quote BEFORE API call
          aiChat.addMessage("attestation", "🔒 TEE Attestation (Before API Call)", 0, {
            quote: quote,
            timestamp: Date.now(),
            stage: "before"
          });
        }
      } catch (error) {
        console.error("❌ Error fetching pre-API attestation:", error);
      }
      
      // STEP 2: Call OpenAI API with RedPill
      console.log("🤖 STEP 2: Calling RedPill OpenAI API with model: openai/o4-mini");
      const completion = await client.chat.completions.create({
        model: 'openai/o4-mini',
        messages: [
          { role: 'user', content: userInput }
        ]
      });
      
      // Extract the AI response
      const aiResponse = completion.choices[0].message.content;
      console.log("✅ Received AI response");
      
      // Add the AI response
      aiChat.addMessage("assistant", aiResponse, 0);
      
      // STEP 3: Fetch attestation quote AFTER API call
      console.log("🔐 STEP 3: Fetching attestation quote after API call...");
      try {
        const attestResponse2 = await fetch('/api/attestation');
        const attestData2 = await attestResponse2.json();
        
        if (attestData2.success && attestData2.quote) {
          const quote = attestData2.quote;
          console.log("✅ Post-API Attestation quote received (length:", quote.length, ")");
          
          // Add attestation message with quote AFTER API call
          aiChat.addMessage("attestation", "🔒 TEE Attestation (After API Call)", 0, {
            quote: quote,
            timestamp: Date.now(),
            stage: "after"
          });
        }
      } catch (error) {
        console.error("❌ Error fetching post-API attestation:", error);
      }
      
    } catch (error) {
      console.error("❌ Error generating response:", error);
      aiChat.addMessage("system", `Error: ${error.message}`, 0);
    }
  };

  // Add this handler for the Enter key
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && aiChat.inputText.trim() && !aiChat.isGenerating) {
      if (!selectedModel) {
        alert("Please select a model before sending a message");
        return;
      }
      e.preventDefault();
      generateResponse();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 overflow-hidden">
      {/* Main Chat Container - Centered with 85% width and 80% height (reduced from 90%) */}
      <div className="relative w-[85%] h-[80%] mt-[-100] flex flex-col bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header with Avatar, Token Display, and Model Selection */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-3">
            {/* Avatar that opens dashboard when clicked */}
            <div 
              className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white cursor-pointer relative"
              onClick={toggleDashboard}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              
              {/* Dashboard Dropdown */}
              {showDashboard && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-lg shadow-lg z-50 overflow-hidden border">
                  <div className="flex justify-center items-center p-3 border-b">
                    <h2 className="text-md font-bold text-black">Dashboard</h2>
                  </div>
                  <Dashboard 
                    tokenBalance={0}
                    aiChat={aiChat}
                    onClose={toggleDashboard}
                    isSubscribed={isSubscribed}
                    daysRemaining={daysRemaining}
                  />
                </div>
              )}
            </div>
            
            {/* Subscription Status Display */}
            <div className="relative">
              <div 
                className={`px-3 py-1 rounded-full text-sm font-medium cursor-pointer ${
                  isSubscribed ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'
                }`}
                onClick={toggleTokens}
              >
                {isSubscribed 
                  ? `✓ Active (${daysRemaining} days)` 
                  : 'Not Subscribed'}
              </div>
              
              {/* Subscription Dropdown */}
              {showTokens && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white rounded-lg shadow-lg z-50 overflow-hidden border">
                  <div className="flex justify-center items-center p-3 border-b">
                    <h2 className="text-md font-bold text-black">Subscription</h2>
                  </div>
                  <div className="p-4">
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">Status:</p>
                      <p className={`font-semibold ${isSubscribed ? 'text-green-600' : 'text-orange-600'}`}>
                        {isSubscribed 
                          ? `Active - ${daysRemaining} days remaining` 
                          : expiresAt 
                            ? 'Expired' 
                            : 'No subscription'}
                      </p>
                    </div>
                    {!connected ? (
                      <p className="text-sm text-gray-600">Connect your wallet to subscribe</p>
                    ) : (
                      <button
                        onClick={() => { setShowSubscribePrompt(true); setShowTokens(false); }}
                        disabled={subLoading}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                      >
                        {subLoading 
                          ? 'Processing...' 
                          : isSubscribed 
                            ? `Renew (${SUBSCRIPTION_AMOUNT} SOL)` 
                            : `Subscribe (${SUBSCRIPTION_AMOUNT} SOL)`}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Model Selector */}
          <Select
            isRequired
            label="Select a model"
            className="max-w-xs"
            size="sm"
            value={selectedModel || "default"}
            onChange={handleModelChange}
          >
            <SelectItem key="default" value="default" textValue="TinyLlama-1.1B-Chat-v1.0">
              TinyLlama-1.1B-Chat-v1.0
            </SelectItem>
          </Select>
          
          {/* New Chat Button */}
          <Button
            color="default"
            variant="light"
            radius="full"
            onClick={aiChat.resetChat}
            size="sm"
            className="flex items-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            New Chat
          </Button>
        </div>
        
        {/* Main Chat Content - REMOVED condition that was hiding content */}
        <>
          {/* Chat Messages - scrollable area */}
          <div className="flex-1 overflow-y-auto p-4">
            {aiChat.messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center max-w-md">
                  <h2 className="text-xl font-semibold mb-3">Welcome to TeeTee</h2>
                  <p className="text-gray-600 text-sm">
                    This is a secure AI assistant running in a TEE
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {aiChat.messages.map((message, index) => {
                  return (
                    <div
                      key={index}
                      className={`flex ${
                        message.role === 'user' 
                          ? 'justify-end' 
                          : message.role === 'attestation'
                            ? 'justify-center' 
                            : 'justify-start'
                      }`}
                    >
                      <div
                        className={`${
                          message.role === 'user'
                            ? 'max-w-[70%] bg-blue-600 text-white'
                            : message.role === 'attestation'
                              ? 'max-w-[90%] bg-purple-50 border border-purple-200'
                              : 'max-w-[70%] bg-gray-100 text-gray-800'
                        } p-3 rounded-lg`}
                      >
                        {message.role === 'attestation' ? (
                          <div className="text-xs">
                            <div className="flex flex-col gap-1">
                              <details className="cursor-pointer">
                                <summary className="font-medium flex items-center justify-between">
                                  <div className="flex items-center text-purple-700">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                    <span className="font-semibold">{message.content}</span>
                                  </div>
                                  <button 
                                    onClick={(e) => {
                                      e.preventDefault();
                                      if (message.attestationQuotes?.quote) {
                                        navigator.clipboard.writeText(message.attestationQuotes.quote);
                                      }
                                    }}
                                    className="p-1 hover:bg-gray-200 rounded ml-2"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                  </button>
                                </summary>
                                <div className="p-2 mt-1 bg-gray-100 rounded overflow-x-auto max-h-40">
                                  <p className="font-mono text-[10px] break-all select-all">
                                    {message.attestationQuotes?.quote || 'No quote available'}
                                  </p>
                                </div>
                              </details>
                              {message.attestationQuotes?.timestamp && (
                                <div className="text-[10px] text-gray-500 mt-1">
                                  {new Date(message.attestationQuotes.timestamp).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="whitespace-pre-line text-sm break-words">{message.content}</p>
                            {message.tokens > 0 && (
                              <div className="mt-1 text-xs opacity-80 text-right">
                                {message.tokens} tokens
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Pending message */}
                {aiChat.isGenerating && (
                  <div className="flex justify-start">
                    <div className="max-w-[70%] p-3 rounded-lg bg-gray-100">
                      <div className="flex space-x-2 items-center">
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></div>
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-500"></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Input Area - at the bottom */}
          <div className="p-4 border-t">
            <div className="flex items-center gap-2">
              <Input
                className="flex-1"
                type="text"
                value={aiChat.inputText}
                onChange={aiChat.handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Type your message here..."
                disabled={aiChat.isGenerating}
                size="md"
                radius="lg"
              />
              <Button
                color="primary"
                disabled={!aiChat.inputText.trim() || aiChat.isGenerating || !selectedModel}
                onClick={generateResponse}
                radius="lg"
                isIconOnly
                size="md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
                </svg>
              </Button>
            </div>
          </div>
        </>
      </div>
      
      {/* Subscription Modal */}
      {showSubscribePrompt && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)' }}>
          <div
            className="w-full max-w-md"
            style={{
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.4)',
              borderRadius: 20,
              boxShadow: '0 10px 30px rgba(0,0,0,0.35)'
            }}
          >
            <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
              <h3 style={{ color: '#111', fontWeight: 700, fontSize: 18 }}>
                {isSubscribed ? 'Renew Subscription' : 'Subscribe to Continue'}
              </h3>
              <button 
                onClick={() => setShowSubscribePrompt(false)} 
                style={{ color: '#666', fontSize: 24, fontWeight: 300, cursor: 'pointer', background: 'none', border: 'none' }}
              >
                ×
              </button>
            </div>
            
            {subError && (
              <div className="text-sm" style={{ color: '#ef4444', padding: '12px 20px', background: '#fee2e2', margin: '12px 20px', borderRadius: 8 }}>
                {subError}
              </div>
            )}
            
            <div style={{ padding: '20px', textAlign: 'center' }}>
              <p style={{ color: '#374151', marginBottom: '20px', fontSize: 14, lineHeight: 1.6 }}>
                {isSubscribed 
                  ? `Extend your subscription by 30 days (Currently ${daysRemaining} days remaining)`
                  : 'Subscribe with 0.001 SOL for 30 days of access to the AI chat'}
              </p>
              
              {!connected ? (
                <div>
                  <p style={{ color: '#6b7280', marginBottom: '16px', fontSize: 14 }}>
                    Please connect your Phantom wallet to subscribe
                  </p>
                  <button
                    onClick={() => setShowSubscribePrompt(false)}
                    style={{
                      width: '100%',
                      padding: '12px 24px',
                      background: '#6366f1',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 12,
                      fontSize: 16,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <div style={{
                    background: '#f3f4f6',
                    border: '1px solid #e5e7eb',
                    borderRadius: 16,
                    padding: '20px',
                    marginBottom: '20px'
                  }}>
                    <div style={{ color: '#111', fontWeight: 700, fontSize: 24, marginBottom: '8px' }}>
                      {SUBSCRIPTION_AMOUNT} SOL
                    </div>
                    <div style={{ color: '#6b7280', fontSize: 14 }}>
                      30 days subscription
                    </div>
                  </div>
                  
                  <button
                    disabled={subLoading}
                    onClick={subscribe}
                    style={{
                      width: '100%',
                      padding: '14px 24px',
                      background: subLoading ? '#d1d5db' : '#6366f1',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 12,
                      fontSize: 16,
                      fontWeight: 600,
                      cursor: subLoading ? 'not-allowed' : 'pointer',
                      transition: 'background 0.2s'
                    }}
                  >
                    {subLoading ? 'Processing…' : (isSubscribed ? 'Renew Subscription' : 'Subscribe Now')}
                  </button>
                  
                  <div style={{ color: '#9ca3af', fontSize: 12, marginTop: '16px' }}>
                    Connected: {publicKey?.toString().slice(0, 4)}...{publicKey?.toString().slice(-4)}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 