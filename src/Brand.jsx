import './brand.css'

export default function Brand({ admin = false, onClick }) {
  return (
    <a href="#home" className="brand" onClick={onClick}>
      <img src="/sunaar-khata-wordmark.png" alt="Sunaar Khata" width="1262" height="134" />
      {admin && <small>ADMIN PORTAL</small>}
    </a>
  )
}
