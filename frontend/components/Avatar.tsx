import { firstName } from '@/lib/format';
import type { User } from '@/lib/types';

export default function Avatar({ user, size = 32 }: { user: Pick<User, 'name' | 'avatar'>; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (user.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="avatar" style={style} src={user.avatar} alt="" />;
  }
  return (
    <span className="avatar initial" style={style} aria-hidden="true">
      {firstName(user.name).charAt(0).toUpperCase()}
    </span>
  );
}
