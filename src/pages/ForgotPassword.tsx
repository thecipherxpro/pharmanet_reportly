import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-healthcare-teal">Forgot Password</h1>
          <p className="text-slate-600 mt-1">Password reset not yet available</p>
        </div>
        <div className="p-4 bg-amber-50 text-amber-800 rounded-md text-sm">
          Password reset functionality is not yet implemented. Please contact your
          pharmacy administrator or support for assistance.
        </div>
        <div className="mt-6 text-center">
          <Link to="/login" className="text-healthcare-teal font-medium hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
