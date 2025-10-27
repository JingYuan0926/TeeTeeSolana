import { useState } from 'react';
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import InstructionsModal from '../components/InstructionsModal';

export default function Models() {
  // Instructions Modal state
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState(null);
  
  // Hardcoded model data
  const combinedModels = [
    {
      id: 0,
      name: 'TinyLlama-1.1B-Chat-v1.0',
      description: 'A compact and efficient language model optimized for chat interactions. Perfect for resource-constrained environments.',
      owner1: '0x1234567890123456789012345678901234567890',
      owner2: '0x0987654321098765432109876543210987654321',
      url: 'https://ba9f1ea9af41d14d9caa1c26e220444d098419ce-3000.dstack-prod5.phala.network',
      modelUrl: 'https://huggingface.co/TinyLlama/TinyLlama-1.1B-Chat-v1.0',
      nodeURL: 'https://ba9f1ea9af41d14d9caa1c26e220444d098419ce-3000.dstack-prod5.phala.network',
      poolBalance: '0',
      hostAddresses: [
        '0x1234567890123456789012345678901234567890',
        '0x0987654321098765432109876543210987654321'
      ],
      numberOfNodes: 2
    },
    {
      id: 1,
      name: 'TinyLlama-1.1B-Chat-v1.0',
      description: 'A compact and efficient language model optimized for chat interactions. Perfect for resource-constrained environments.',
      owner1: '0xabcdef1234567890abcdef1234567890abcdef12',
      owner2: '0x0000000000000000000000000000000000000001',
      url: 'https://node2.example.com',
      modelUrl: 'https://huggingface.co/TinyLlama/TinyLlama-1.1B-Chat-v1.0',
      nodeURL: 'https://node2.example.com',
      poolBalance: '0',
      hostAddresses: [
        '0xabcdef1234567890abcdef1234567890abcdef12'
      ],
      numberOfNodes: 2
    },
    {
      id: 2,
      name: 'TinyLlama-1.1B-Chat-v1.0',
      description: 'A compact and efficient language model optimized for chat interactions. Perfect for resource-constrained environments.',
      owner1: '0x5555555555555555555555555555555555555555',
      owner2: '0x6666666666666666666666666666666666666666',
      url: 'https://node3.example.com',
      modelUrl: 'https://huggingface.co/TinyLlama/TinyLlama-1.1B-Chat-v1.0',
      nodeURL: 'https://node3.example.com',
      poolBalance: '0',
      hostAddresses: [
        '0x5555555555555555555555555555555555555555',
        '0x6666666666666666666666666666666666666666'
      ],
      numberOfNodes: 2
    }
  ];
  
  const handleModelClick = (model) => {
    console.log("Model clicked:", model.name);
    setSelectedModel(model);
    setIsInstructionsOpen(true);
  };
  
  // Format wallet address for display
  const formatAddress = (addr) => {
    if (!addr) return '';
    return addr.slice(0, 6) + '...' + addr.slice(-4);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Models</h1>
            <p className="text-gray-600">
              Try, test, and deploy from a wide range of model types, sizes, and specializations. 
              <a href="#" className="text-blue-600 ml-1">Learn more</a>.
            </p>
          </div>
        </div>

        {/* Models Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {combinedModels.map((model) => (
            <div key={model.id} onClick={() => handleModelClick(model)}>
              <Card 
                className="w-full cursor-pointer hover:shadow-md transition-shadow" 
                shadow="sm"
              >
                <CardBody className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded overflow-hidden">
                      <div className="relative w-8 h-8">
                        <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                          {model.name.charAt(0)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold">{model.name} (#{model.id + 1})</h3>
                          <span className="text-xs px-2 py-1 bg-gray-100 rounded">Model</span>
                        </div>
                        
                        {/* Active status indicator */}
                        {model.hostAddresses.length >= 2 ? (
                          <div className="flex items-center gap-1">
                            <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                            <span className="text-xs text-green-600">Active</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                            <span className="text-xs text-yellow-600">Available for hosting</span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{model.description}</p>
                      
                      {/* Host information */}
                      <div className="mt-2">
                        <p className="text-xs text-gray-500 mb-1">
                          Hosted by {model.hostAddresses.length} node(s) of {model.numberOfNodes} required
                        </p>
                        {model.hostAddresses.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {model.hostAddresses.map((address, idx) => (
                              <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                                {formatAddress(address)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Add a button at the bottom */}
                  <div className="mt-3 flex justify-end">
                    <Button 
                      color="primary" 
                      size="sm" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleModelClick(model);
                      }}
                    >
                      View Instructions
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </div>
          ))}
        </div>
      </div>
      
      {/* Instructions Modal */}
      <InstructionsModal 
        isOpen={isInstructionsOpen} 
        onClose={() => setIsInstructionsOpen(false)} 
        model={selectedModel}
      />
    </div>
  );
} 