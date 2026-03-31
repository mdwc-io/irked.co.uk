import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { adminApi } from '../../services/api';
import { 
  Users, AlertCircle, CheckCircle, Loader2, Ban, Key, UserX, Shield, Edit, X, Save
} from 'lucide-react';

const MembersTab = ({ user }) => {
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [resetPasswordUserId, setResetPasswordUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [memberActionLoading, setMemberActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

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
      if (selectedMember?.user_id === userId) {
        setSelectedMember(prev => ({ ...prev, role: newRole }));
      }
      setSuccess(`User role updated to ${newRole}`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setMemberActionLoading(null);
    }
  };

  const openMemberModal = (member) => {
    setSelectedMember({ ...member });  // Clone to allow editing
    setEditModalOpen(true);
    setResetPasswordUserId(null);
    setNewPassword('');
  };

  const closeMemberModal = () => {
    setEditModalOpen(false);
    setSelectedMember(null);
    setResetPasswordUserId(null);
    setNewPassword('');
  };

  const handleSaveProfile = async () => {
    if (!selectedMember) return;
    setMemberActionLoading(selectedMember.user_id);
    setError('');
    try {
      await adminApi.updateUserProfile(selectedMember.user_id, {
        name: selectedMember.name,
        email: selectedMember.email
      });
      setMembers(prev => prev.map(m => 
        m.user_id === selectedMember.user_id 
          ? { ...m, name: selectedMember.name, email: selectedMember.email } 
          : m
      ));
      setSuccess('Profile updated successfully');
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
              className={`border-2 cursor-pointer transition-all hover:shadow-md ${member.is_suspended ? 'border-red-200 bg-red-50' : 'hover:border-[#B8860B]/50'}`}
              onClick={() => openMemberModal(member)}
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
                        <Edit className="w-4 h-4 text-gray-400" />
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
                  
                  <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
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
                          onClick={(e) => { e.stopPropagation(); setResetPasswordUserId(member.user_id); }}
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
                        onClick={(e) => { e.stopPropagation(); handleSuspendUser(member.user_id); }}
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
                        onClick={(e) => { e.stopPropagation(); handleDeleteUser(member.user_id, member.name); }}
                        disabled={member.user_id === user.user_id || member.role === 'admin' || memberActionLoading === member.user_id}
                        className="h-8 px-2"
                        title={member.role === 'admin' ? 'Change role to User first to delete' : 'Delete user'}
                      >
                        <UserX className={`w-4 h-4 ${member.role === 'admin' ? 'text-gray-300' : 'text-red-600'}`} />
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

      {/* Member Edit Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="font-sans flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#B8860B] flex items-center justify-center text-white font-bold">
                {selectedMember?.name?.charAt(0) || '?'}
              </div>
              Edit member
            </DialogTitle>
            <DialogDescription className="font-serif">
              Manage {selectedMember?.name}'s account settings
            </DialogDescription>
          </DialogHeader>
          
          {selectedMember && (
            <div className="space-y-6 py-4">
              {/* Editable Name (for non-Google users) */}
              <div className="space-y-2">
                <Label className="font-sans">Name</Label>
                {selectedMember.auth_provider !== 'google' ? (
                  <Input
                    value={selectedMember.name || ''}
                    onChange={(e) => setSelectedMember(prev => ({ ...prev, name: e.target.value }))}
                    className="font-sans"
                    placeholder="User name"
                  />
                ) : (
                  <p className="text-sm text-gray-600 font-sans">{selectedMember.name}</p>
                )}
              </div>

              {/* Editable Email (for non-Google users) */}
              <div className="space-y-2">
                <Label className="font-sans">Email</Label>
                {selectedMember.auth_provider !== 'google' ? (
                  <Input
                    type="email"
                    value={selectedMember.email || ''}
                    onChange={(e) => setSelectedMember(prev => ({ ...prev, email: e.target.value }))}
                    className="font-sans"
                    placeholder="user@example.com"
                  />
                ) : (
                  <p className="text-sm text-gray-600 font-sans">{selectedMember.email}</p>
                )}
                {selectedMember.auth_provider === 'google' && (
                  <p className="text-xs text-gray-400 font-sans">Google users cannot have their email changed</p>
                )}
              </div>

              {/* Role Selector */}
              <div className="space-y-2">
                <Label className="font-sans">Role</Label>
                <Select
                  value={selectedMember.role || 'user'}
                  onValueChange={(value) => handleUpdateUserRole(selectedMember.user_id, value)}
                  disabled={selectedMember.user_id === user.user_id || memberActionLoading === selectedMember.user_id}
                >
                  <SelectTrigger className="font-sans">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user" className="font-sans">User</SelectItem>
                    <SelectItem value="author" className="font-sans">Author</SelectItem>
                    <SelectItem value="admin" className="font-sans">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Membership Info */}
              <div className="space-y-2">
                <Label className="font-sans">Membership</Label>
                <Badge className={`font-sans ${
                  selectedMember.membership_tier === 'premium' ? 'bg-amber-100 text-amber-800' :
                  selectedMember.membership_tier === 'supporter' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {selectedMember.membership_tier || 'Free'}
                </Badge>
              </div>

              {/* Auth Provider */}
              <div className="space-y-2">
                <Label className="font-sans">Sign-in method</Label>
                <p className="text-sm text-gray-600 font-sans capitalize">
                  {selectedMember.auth_provider || 'Email/Password'}
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-4 border-t">
                {/* Save Profile (for non-Google users) */}
                {selectedMember.auth_provider !== 'google' && (
                  <Button
                    onClick={handleSaveProfile}
                    disabled={memberActionLoading === selectedMember.user_id}
                    className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save profile
                  </Button>
                )}

                {/* Reset Password (for non-Google users) */}
                {selectedMember.auth_provider !== 'google' && (
                  <Button
                    variant="outline"
                    onClick={() => setResetPasswordUserId(selectedMember.user_id)}
                    disabled={memberActionLoading === selectedMember.user_id}
                    className="font-sans"
                  >
                    <Key className="w-4 h-4 mr-2" />
                    Reset password
                  </Button>
                )}

                {/* Suspend/Unsuspend */}
                <Button
                  variant={selectedMember.is_suspended ? 'default' : 'outline'}
                  onClick={() => {
                    handleSuspendUser(selectedMember.user_id);
                    setSelectedMember(prev => ({ ...prev, is_suspended: !prev.is_suspended }));
                  }}
                  disabled={selectedMember.user_id === user.user_id || memberActionLoading === selectedMember.user_id}
                  className={`font-sans ${selectedMember.is_suspended ? 'bg-green-600 hover:bg-green-700' : ''}`}
                >
                  {selectedMember.is_suspended ? (
                    <>
                      <Shield className="w-4 h-4 mr-2" />
                      Unsuspend
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4 mr-2" />
                      Suspend
                    </>
                  )}
                </Button>

                {/* Delete */}
                <Button
                  variant="destructive"
                  onClick={() => {
                    handleDeleteUser(selectedMember.user_id, selectedMember.name);
                    closeMemberModal();
                  }}
                  disabled={selectedMember.user_id === user.user_id || selectedMember.role === 'admin' || memberActionLoading === selectedMember.user_id}
                  className="font-sans"
                >
                  <UserX className="w-4 h-4 mr-2" />
                  Delete user
                </Button>
              </div>

              {/* Password Reset Form */}
              {resetPasswordUserId === selectedMember.user_id && (
                <div className="p-4 bg-gray-50 rounded-lg border">
                  <h4 className="font-medium text-sm mb-2 font-sans">Set new password</h4>
                  <div className="flex gap-2">
                    <Input
                      type="password"
                      placeholder="New password (min 8 characters)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1 font-sans"
                    />
                    <Button
                      onClick={() => {
                        handleResetPassword(selectedMember.user_id);
                        setSelectedMember(prev => prev);
                      }}
                      disabled={!newPassword || newPassword.length < 8}
                      className="bg-[#B8860B] hover:bg-[#8B6914] text-white font-sans"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MembersTab;
