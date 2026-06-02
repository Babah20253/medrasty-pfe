import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTeacher } from '../../context/TeacherContext';
import DashboardUserMenu from '../header/DashboardUserMenu';

export default function TeacherUserMenu() {
  const { t } = useLanguage();
  const { profile, school } = useTeacher();

  return (
    <DashboardUserMenu
      avatarLetter="E"
      triggerName={profile.name}
      headTitle={profile.name}
      headLines={[profile.subject, school.name]}
      photoKey="medrasty_teacher_photo"
    >
      <ul className="app-header__user-dropdown-list">
        <li>
          <Link to="/teacher/profile" className="app-header__user-dropdown-item">
            {t('header.profile')}
          </Link>
        </li>
        <li>
          <Link to="/teacher/settings" className="app-header__user-dropdown-item">
            {t('header.settings')}
          </Link>
        </li>
      </ul>
    </DashboardUserMenu>
  );
}
