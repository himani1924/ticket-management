import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { CURRENT_USER_KEY, DEFAULT_USER_ID } from '../constants';

export default function UserPicker() {
  const [users, setUsers] = useState([]);
  const [selectedId, setSelectedId] = useState(
    () => localStorage.getItem(CURRENT_USER_KEY) || DEFAULT_USER_ID
  );

  useEffect(() => {
    api.getUsers().then(setUsers).catch(console.error);
  }, []);

  const handleChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    localStorage.setItem(CURRENT_USER_KEY, id);
    window.dispatchEvent(new Event('currentUserChanged'));
  };

  return (
    <label className="user-picker">
      Acting as:{' '}
      <select value={selectedId} onChange={handleChange}>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
    </label>
  );
}
