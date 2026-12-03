import React from 'react';
import PropTypes from 'prop-types';
import UserXpDirectoryView from './components/UserXpDirectoryView';
import UserXpDetailView from './components/UserXpDetailView';

export default function UserXpManagementPage({ userId, onNavigate }) {
  if (userId) {
    return <UserXpDetailView key={String(userId)} userId={userId} onNavigate={onNavigate} />;
  }

  return <UserXpDirectoryView key="directory" onNavigate={onNavigate} />;
}

UserXpManagementPage.propTypes = {
  userId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onNavigate: PropTypes.func.isRequired,
};
