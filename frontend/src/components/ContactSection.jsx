import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useToast } from '../hooks/use-toast';
import { contactApi } from '../services/api';
import { Mail, Crown, Clock, ArrowRight } from 'lucide-react';

const ContactSection = ({ contact }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await contactApi.submit(formData.name, formData.email, formData.message);
      toast({
        title: "Message sent!",
        description: "We'll get back to you within 24 hours.",
      });
      setFormData({ name: '', email: '', message: '' });
    } catch (err) {
      toast({
        title: "Failed to send",
        description: "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-20 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 font-sans">
            {contact.title}
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto font-serif">
            {contact.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Form */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-gray-900 font-sans">Drop us a line</CardTitle>
              <CardDescription className="text-base font-serif">
                We actually read every message and respond to real humans. No bots here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Input
                    type="text"
                    name="name"
                    placeholder="Your name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="border-2 focus:border-gray-900 transition-colors duration-200 font-sans"
                  />
                </div>
                <div>
                  <Input
                    type="email"
                    name="email"
                    placeholder="Your email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="border-2 focus:border-gray-900 transition-colors duration-200 font-sans"
                  />
                </div>
                <div>
                  <Textarea
                    name="message"
                    placeholder="What's on your mind?"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={6}
                    className="border-2 focus:border-gray-900 transition-colors duration-200 resize-none font-sans"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gray-600 hover:bg-gray-900 text-white py-6 text-lg transition-all duration-300 font-sans"
                >
                  {submitting ? 'Sending...' : 'Send message'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Contact Info */}
          <div className="space-y-6">
            {/* Join the Community Card */}
            <Card className="border-2 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200">
              <CardHeader>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-4">
                  <Crown className="w-6 h-6 text-amber-600" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 font-sans">
                  Join the community
                </CardTitle>
                <CardDescription className="text-base leading-relaxed font-serif">
                  Become a member to unlock premium content, connect with like-minded people, 
                  and support independent writing.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => navigate('/pricing')}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-sans group"
                  data-testid="join-community-button"
                >
                  View membership options
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader>
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                  <Mail className="w-6 h-6 text-gray-700" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 font-sans">
                  Email us directly
                </CardTitle>
                <CardDescription className="text-base leading-relaxed font-serif">
                  Prefer email? Reach out to us at hello@irked.co.uk for partnerships, 
                  press enquiries, or just to say hi.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <a 
                  href="mailto:hello@irked.co.uk"
                  className="text-[#B8860B] font-semibold hover:text-[#8B6914] font-sans inline-flex items-center"
                >
                  hello@irked.co.uk →
                </a>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader>
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="w-6 h-6 text-gray-700" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 font-sans">
                  Quick response promise
                </CardTitle>
                <CardDescription className="text-base leading-relaxed font-serif">
                  We'll get back to you within 24 hours. If it's urgent or particularly interesting, probably much sooner.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;