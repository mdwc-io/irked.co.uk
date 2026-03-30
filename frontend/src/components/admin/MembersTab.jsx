import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { adminApi } from '../../services/api';
import { 
  Users, AlertCircle, CheckCircle, Loader2, Ban, Key, UserX, Shield
} from 'lucide-react';

const MembersTab = ({ user }) => {
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [memberActionLoading, setMemberActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchMembers = async () => {
      setMembersLoading(true);
      try {
        const data = await adminApi.getUsers();
        setMembers(data);
      } catch (err) {
        // Error: Failed to fetch members: - handled silently
      } finally {
        setMembersLoading(false);
      }
    };
    fetchMembers();
  }, []);

  const handleSuspendUser = async (userId) => {
    if (!window.confirm('Are you sure you want to suspend/unsuspend this user?')) return;
    setMemberActionLoading(userId);
    setError('');
    try {
      const result = await adminApi.suspendUser(userId);
      setMembers(prev => prev.map(m => 
        m.user_id === userId ? { ...m, is_suspended: result.is_suspended } : m
      ));
      setSuccess(result.message);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${userName}? This cannot be undone.`)) return;
    setMemberActionLoading(userId);
    setError('');
    try {
      await adminApi.deleteUser(userId);
      setMembers(prev => prev.filter(m => m.user_id !== userId));
      setSuccess('User deleted successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleResetPassword = async (userId) => {
    if (!newPassword || newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setMemberActionLoading(userId);
    setError('');
    try {
      await adminApi.resetUserPassword(userId, newPassword);
      setSuccess('Password reset successfully');
      setResetPasswordUserId(null);
      setNewPassword('');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    setMemberActionLoading(userId);
    setError('');
    try {
      await adminApi.updateUserRole(userId, newRole);
      setMembers(prev => prev.map(m => 
        m.user_id === userId ? { ...m, role: newRole } : m
      ));
      setSuccess(`User role updated to ${newRole}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  if (membersLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-[#B8860B] animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="members-tab">
      <h2 className="text-2xl font-bold mb-6 font-sans">Member management</h2>
      <p className="text-gray-600 mb-6 font-serif">
        Manage user accounts, roles, and permissions.
      </p>
      
      {members.length === 0 ? (
        <Card className="border-2">
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-sans">No members found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Error/Success Messages */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
              <AlertCircle className="w-5 h-5" />
              <span className="font-sans text-sm">{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
              <CheckCircle className="w-5 h-5" />
              <span className="font-sans text-sm">{success}</span>
            </div>
          )}

          {/* Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="border-2">
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-gray-900">{members.length}</p>
                <p className="text-sm text-gray-500 font-sans">Total members</p>
              </CardContent>
            </Card>
            <Card className="border-2">
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-green-600">{members.filter(m => m.role === 'admin').length}</p>
                <p className="text-sm text-gray-500 font-sans">Admins</p>
              </CardContent>
            </Card>
            <Card className="border-2">
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-blue-600">{members.filter(m => m.role === 'author').length}</p>
                <p className="text-sm text-gray-500 font-sans">Authors</p>
              </CardContent>
            </Card>
            <Card className="border-2">
              <CardContent className="pt-6 text-center">
                <p className="text-3xl font-bold text-amber-600">{members.filter(m => m.membership_tier === 'premium' || m.membership_tier === 'supporter').length}</p>
                <p className="text-sm text-gray-500 font-sans">Paid members</p>
              </CardContent>
            </Card>
          </div>

          {/* Members List */}
          {members.map((member) => (
            <Card 
              key={member.user_id} 
              className={`border-2 ${member.is_suspended ? 'border-red-200 bg-red-50' : ''}`}
            >
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-[#B8860B] flex items-center justify-center text-white font-bold">
                      {member.name?.charAt(0) || '?'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg font-sans">{member.name}</h3>
                        {member.is_suspended && (
                          <Badge className="bg-red-100 text-red-800 font-sans">Suspended</Badge>
                        )}
                      </div>
                      <p className="text-gray-500 text-sm font-sans">{member.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={`font-sans ${
                          member.role === 'admin' ? 'bg-red-100 text-red-800' :
                          member.role === 'author' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {member.role || 'user'}
                        </Badge>
                        <Badge className={`font-sans ${
                          member.membership_tier === 'premium' ? 'bg-purple-100 text-purple-800' :
                          member.membership_tier === 'supporter' ? 'bg-amber-100 text-amber-800' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {member.membership_tier || 'free'}
                        </Badge>
                        <Badge className={`font-sans ${
                          member.auth_provider === 'google' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {member.auth_provider === 'google' ? 'Google' : 'Email'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    {/* Role selector */}
                    <Select
                      value={member.role || 'user'}
                      onValueChange={(value) => handleUpdateUserRole(member.user_id, value)}
                      disabled={member.user_id === user.user_id || memberActionLoading === member.user_id}
                    >
                      <SelectTrigger className="w-28 h-8 font-sans text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user" className="font-sans text-xs">User</SelectItem>
                        <SelectItem value="author" className="font-sans text-xs">Author</SelectItem>
                        <SelectItem value="admin" className="font-sans text-xs">Admin</SelectItem>
                      </SelectContent>
                    </Select>

                    <div className="flex gap-1">
                      {/* Reset password (only for non-Google users) */}
                      {member.auth_provider !== 'google' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setResetPasswordUserId(member.user_id)}
                          disabled={memberActionLoading === member.user_id}
                          className="h-8 px-2"
                          title="Reset password"
                        >
                          <Key className="w-4 h-4 text-blue-600" />
                        </Button>
                      )}
                      
                      {/* Suspend/Unsuspend */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSuspendUser(member.user_id)}
                        disabled={member.user_id === user.user_id || memberActionLoading === member.user_id}
                        className="h-8 px-2"
                        title={member.is_suspended ? 'Unsuspend user' : 'Suspend user'}
                      >
                        {member.is_suspended ? (
                          <Shield className="w-4 h-4 text-green-600" />
                        ) : (
                          <Ban className="w-4 h-4 text-amber-600" />
                        )}
                      </Button>
                      
                      {/* Delete */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteUser(member.user_id, member.name)}
                        disabled={member.user_id === user.user_id || member.role === 'admin' || memberActionLoading === member.user_id}
                        className="h-8 px-2"
                        title="Delete user"
                      >
                        <UserX className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Password Reset Form */}
                {resetPasswordUserId === member.user_id && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium text-sm mb-2 font-sans">Reset password for {member.name}</h4>
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        placeholder="New password (min 8 characters)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="flex-1 font-sans h-9"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleResetPassword(member.user_id)}
                        disabled={memberActionLoading === member.user_id}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-sans"
                      >
                        {memberActionLoading === member.user_id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          'Reset'
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setResetPasswordUserId(null);
                          setNewPassword('');
                        }}
                        className="font-sans"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MembersTab;
