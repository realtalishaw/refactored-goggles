import React from 'react';
import { Link } from 'react-router-dom';
import { SignIn } from '@clerk/clerk-react';

const SignInPage = () => {
  return (
    <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex justify-center">
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
              <div className="flex space-x-1">
                <div className="w-1 h-2 bg-white rounded-full"></div>
                <div className="w-1 h-3 bg-white rounded-full"></div>
                <div className="w-1 h-4 bg-white rounded-full"></div>
              </div>
            </div>
          </div>
          <h2 className="mt-6 text-2xl font-bold text-gray-900">
            Sign in to Weave
          </h2>
        </div>
        
        <SignIn 
          redirectUrl="/home"
          appearance={{
            elements: {
              formButtonPrimary: 'bg-black hover:bg-gray-800 text-white',
              card: 'shadow-lg',
            }
          }}
        />
        
        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <Link
              to="/signup"
              className="font-medium text-orange-600 hover:text-orange-500 transition-colors underline"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;

