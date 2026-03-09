import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateRequired,
} from '../lib/validation';

export default function Signup() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    pharmacy_name: '',
    address: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const update = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const errs: Record<string, string> = {};
    const nameErr = validateRequired(form.full_name, 'Full name');
    if (nameErr) errs.full_name = nameErr;
    const pharmErr = validateRequired(form.pharmacy_name, 'Pharmacy name');
    if (pharmErr) errs.pharmacy_name = pharmErr;
    const addrErr = validateRequired(form.address, 'Address');
    if (addrErr) errs.address = addrErr;
    const emailErr = validateEmail(form.email);
    if (emailErr) errs.email = emailErr;
    const pwdErr = validatePassword(form.password);
    if (pwdErr) errs.password = pwdErr;
    const confirmErr = validateConfirmPassword(form.password, form.confirm_password);
    if (confirmErr) errs.confirm_password = confirmErr;

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    try {
      const res = await authApi.signup(form);
      const data = res as { token: string; user: unknown };
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-healthcare-teal">Pharmanet Reportly</h1>
          <p className="text-slate-600 mt-1">Create your pharmacy account</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm">{error}</div>
          )}
          {(['full_name', 'pharmacy_name', 'address', 'email', 'password', 'confirm_password'] as const).map(
            (k) => (
              <div key={k}>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {k === 'full_name' && 'Full Name'}
                  {k === 'pharmacy_name' && 'Pharmacy Name'}
                  {k === 'address' && 'Address'}
                  {k === 'email' && 'Email'}
                  {k === 'password' && 'Password'}
                  {k === 'confirm_password' && 'Confirm Password'}
                </label>
                <input
                  type={
                    k === 'email'
                      ? 'email'
                      : k.includes('password')
                      ? 'password'
                      : 'text'
                  }
                  value={form[k]}
                  onChange={(e) => update(k, e.target.value)}
                  className="w-full px-3 py-2 border rounded-md border-slate-300 focus:ring-2 focus:ring-healthcare-teal focus:border-healthcare-teal"
                  placeholder={
                    k === 'password'
                      ? 'Min 8 chars, uppercase, lowercase, number'
                      : k === 'confirm_password'
                      ? '••••••••'
                      : undefined
                  }
                />
                {fieldErrors[k] && (
                  <p className="mt-1 text-sm text-red-600">{fieldErrors[k]}</p>
                )}
              </div>
            )
          )}
          <button
            type="submit"
            className="w-full py-2.5 bg-healthcare-teal text-white font-medium rounded-md hover:bg-healthcare-tealDark transition-colors"
          >
            Create Account
          </button>
        </form>
        <p className="mt-6 text-center text-slate-600 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-healthcare-teal font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
