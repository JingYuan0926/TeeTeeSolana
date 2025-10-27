import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useWallet } from '@solana/wallet-adapter-react';

// Dynamically import wallet button to avoid SSR issues
const WalletMultiButtonDynamic = dynamic(
  async () => (await import('@solana/wallet-adapter-react-ui')).WalletMultiButton,
  { ssr: false }
);

export default function Header() {
  const { connected } = useWallet();

  return (
    <div className="w-full relative border-b border-gray-200">
      <div className="w-full max-w-6xl mx-auto relative">
        <div className="flex justify-between items-center py-6">
          <div className="w-1/5 relative">
            <Link href="/">
              <div className="cursor-pointer relative">
                <Image 
                  src="/logo.png" 
                  alt="TeeTee Logo" 
                  width={100} 
                  height={40} 
                  priority
                />
                <span className="absolute left-[105px] top-1/2 -translate-y-1/2 font-bold text-xl text-black-600">
                  TeeTee
                </span>
              </div>
            </Link>
          </div>
          
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="flex items-center gap-8">
              <Link href="/chat">
                <span className="font-medium cursor-pointer hover:text-blue-600 transition-colors whitespace-nowrap">Chat</span>
              </Link>
              <Link href="/models">
                <span className="font-medium cursor-pointer hover:text-blue-600 transition-colors whitespace-nowrap">Models</span>
              </Link>
            </div>
          </div>
          
          <div className={`flex ${connected ? 'min-w-fit -mr-16' : 'w-1/5'} justify-end`}>
            <WalletMultiButtonDynamic />
          </div>
        </div>
      </div>
    </div>
  );
} 