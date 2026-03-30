import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { paymentsApi } from '../services/api';
import { CheckCircle, XCircle, ArrowRight, Home } from 'lucide-react';

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [paymentDetails, setPaymentDetails] = useState(null);
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId) {
        setStatus('error');
        return;
      }
      
      try {
        const result = await paymentsApi.getStatus(sessionId);
        setPaymentDetails(result);
        setStatus(result.status === 'complete' ? 'success' : 'pending');
      } catch (err) {
        // Error: Payment verification failed: - handled silently
        setStatus('error');
      }
    };

    verifyPayment();
  }, [sessionId]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="pt-24 pb-16 px-6 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#B8860B] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 font-sans">Verifying your payment...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-lg mx-auto">
          <Card className="border-2 text-center">
            <CardContent className="py-12">
              {status === 'success' ? (
                <>
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-12 h-12 text-green-600" />
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4 font-sans">Payment successful!</h1>
                  <p className="text-gray-600 mb-8 font-serif">
                    Thank you for your support. Your membership has been activated and you now have access to all the benefits.
                  </p>
                  {paymentDetails && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-8 text-left">
                      <p className="text-sm text-gray-600 font-sans">
                        <strong>Plan:</strong> {paymentDetails.plan || 'Supporter'}
                      </p>
                      <p className="text-sm text-gray-600 font-sans">
                        <strong>Amount:</strong> £{paymentDetails.amount || '4.99'}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <XCircle className="w-12 h-12 text-yellow-600" />
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4 font-sans">
                    {status === 'pending' ? 'Payment pending' : 'Something went wrong'}
                  </h1>
                  <p className="text-gray-600 mb-8 font-serif">
                    {status === 'pending' 
                      ? 'Your payment is being processed. This may take a few minutes.'
                      : 'We couldn\'t verify your payment. Please contact support if you were charged.'}
                  </p>
                </>
              )}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/profile')}
                  className="bg-gray-600 hover:bg-gray-900 text-white font-sans"
                >
                  View profile
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/')}
                  className="font-sans"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Back to home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
};

const PaymentCancel = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-lg mx-auto">
          <Card className="border-2 text-center">
            <CardContent className="py-12">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-12 h-12 text-gray-400" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-4 font-sans">Payment cancelled</h1>
              <p className="text-gray-600 mb-8 font-serif">
                No worries! Your payment was cancelled and you haven't been charged. 
                You can upgrade your membership anytime from your profile.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={() => navigate('/profile')}
                  className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                >
                  Try again
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/')}
                  className="font-sans"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Back to home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export { PaymentSuccess, PaymentCancel };
