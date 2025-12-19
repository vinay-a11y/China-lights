import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Zap, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(username, password);
    
    if (result.success) {
      toast.success('Login successful');
      navigate('/dashboard');
    } else {
      toast.error(result.error);
    }
    
    setLoading(false);
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const response = await axios.post(`${API_URL}/seed`);
      toast.success('Database seeded successfully!');
      console.log('Seed data:', response.data);
    } catch (error) {
      if (error.response?.data?.message === 'Database already seeded') {
        toast.info('Database already has data');
      } else {
        toast.error('Failed to seed database');
      }
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 relative"
      style={{
        background: 'linear-gradient(to bottom right, #09090b 0%, #0c0c0e 50%, #09090b 100%)'
      }}
    >
      {/* Background overlay with image */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1588925511374-5fb0ad0b3237?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsZWQlMjBsaWdodGluZyUyMHdhcmVob3VzZSUyMGludGVyaW9yJTIwZGFya3xlbnwwfHx8fDE3NjYxNjg5MzV8MA&ixlib=rb-4.1.0&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      
      {/* Grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `
            linear-gradient(to right, #3b82f6 1px, transparent 1px),
            linear-gradient(to bottom, #3b82f6 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px'
        }}
      />

      <Card className="w-full max-w-md bg-[#121214]/90 border-[#27272a] backdrop-blur-xl relative z-10">
        <CardHeader className="space-y-4 pb-6">
          <div className="flex items-center justify-center">
            <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <Zap className="w-8 h-8 text-blue-400" strokeWidth={1.5} />
            </div>
          </div>
          <div className="text-center">
            <CardTitle 
              className="text-2xl font-bold text-[#f4f4f5] tracking-tight"
              style={{ fontFamily: 'Manrope, sans-serif' }}
            >
              Lumina ERP
            </CardTitle>
            <CardDescription className="text-[#a1a1aa] mt-1">
              LED Lighting Management System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-[#a1a1aa] text-sm">
                Username
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                data-testid="login-username"
                className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b] focus:border-blue-500 focus:ring-blue-500/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#a1a1aa] text-sm">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  data-testid="login-password"
                  className="bg-[#09090b] border-[#27272a] text-[#f4f4f5] placeholder:text-[#52525b] focus:border-blue-500 focus:ring-blue-500/20 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525b] hover:text-[#a1a1aa] transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              data-testid="login-submit"
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#27272a]">
            <Button
              type="button"
              variant="outline"
              onClick={handleSeedDatabase}
              disabled={seeding}
              data-testid="seed-database-btn"
              className="w-full border-[#27272a] text-[#a1a1aa] hover:bg-[#27272a] hover:text-[#f4f4f5]"
            >
              {seeding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Seeding...
                </>
              ) : (
                'Initialize Demo Data'
              )}
            </Button>
            <p className="text-xs text-[#52525b] text-center mt-3">
              Demo credentials after seeding:<br />
              <span className="font-mono text-[#a1a1aa]">admin / admin123</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
