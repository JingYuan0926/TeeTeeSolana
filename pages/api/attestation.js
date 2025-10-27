export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const ATTESTATION_URL = "https://ba9f1ea9af41d14d9caa1c26e220444d098419ce-3000.dstack-prod5.phala.network/attest/quick";
    
    const response = await fetch(ATTESTATION_URL);
    const data = await response.json();
    
    // Return the attestation data
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching attestation:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
}

