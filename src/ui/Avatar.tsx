import { avatarEmoji, avatarTile } from './art';

interface Props {
  avatar: string;
  size?: number;
  label?: string;
}

export function Avatar({ avatar, size = 120, label }: Props) {
  return (
    <span
      className="avatar"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, fontSize: size * 0.58, background: avatarTile(avatar) }}
    >
      {avatarEmoji(avatar)}
    </span>
  );
}
