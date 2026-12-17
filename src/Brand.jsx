import './brand.css'

export function BrandMark({ size = 42 }) {
  return (
    <span className="brandMarkWrap" style={{ width: size, height: size }}>
      <img
        className="brandMark"
        src="/sunaar-khata-emblem.png"
        width={size}
        height={size}
        alt=""
      />
    </span>
  )
}

export default function Brand({ admin = false, onClick }) {
  return (
    <a href="#home" className="brand" onClick={onClick} aria-label="Sunaar Khata">
      <BrandMark size={42} />
      <span className="brandText">
        <span className="brandName">SUNAAR KHATA</span>
        <small className="brandSub">{admin ? 'ADMIN PORTAL' : 'GROWTH COMMUNITY'}</small>
      </span>
    </a>
  )
}
