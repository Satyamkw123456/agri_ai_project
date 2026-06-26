async function testAuth() {
  console.log("Testing /api/auth/send-otp");
  const sendRes = await fetch('http://localhost:3000/api/auth/send-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9999999999' })
  });
  
  if (!sendRes.ok) {
    console.error("Send OTP failed", sendRes.status, await sendRes.text());
    return;
  }
  const sendData = await sendRes.json();
  console.log("Send OTP Response:", sendData);
  
  const devOtp = sendData.devOtp;
  
  console.log("Testing /api/auth/verify-otp with", devOtp);
  const verifyRes = await fetch('http://localhost:3000/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9999999999', otp: devOtp })
  });
  
  if (!verifyRes.ok) {
    console.error("Verify OTP failed", verifyRes.status, await verifyRes.text());
    return;
  }
  const verifyData = await verifyRes.json();
  console.log("Verify OTP Response:", verifyData);

  const token = verifyData.accessToken;
  
  console.log("Testing /api/auth/profile");
  const profileRes = await fetch('http://localhost:3000/api/auth/profile', {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ name: 'Test Farmer', state: 'Maharashtra' })
  });
  const profileData = await profileRes.json();
  console.log("Profile Response:", profileData);
}

testAuth().catch(console.error);
