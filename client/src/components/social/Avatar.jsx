// round profile photo, or the first letter of the name when there is no photo
function Avatar({ user, size = 40 }) {
  const style = { width: size, height: size, fontSize: size * 0.45 }
  if (user.avatarUrl) {
    return <img className="sc-avatar" src={user.avatarUrl} alt={user.name} style={style} />
  }
  return (
    <span className="sc-avatar" style={style} aria-hidden="true">
      {user.name.slice(0, 1).toLocaleUpperCase('tr')}
    </span>
  )
}

export default Avatar
