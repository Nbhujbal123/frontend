import React, { useState, useEffect } from 'react'
import { FaUser, FaShoppingBag, FaHistory, FaPhone, FaEnvelope, FaSignOutAlt, FaChevronDown, FaChevronUp, FaReceipt, FaClock, FaCheckCircle, FaUtensils, FaMotorcycle, FaBox } from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

interface Order {
  _id: string
  user: string
  items: Array<{
    menuItemId: number
    name: string
    price: number
    quantity: number
  }>
  total: number
  orderStatus: string
  createdAt: string 
}

interface Bill {
  _id: string
  customerId: string
  customerName: string
  items: Array<{
    productId: number
    name: string
    price: number
    quantity: number
  }>
  subtotal: number
  tax: number
  deliveryFee: number
  totalAmount: number
  status: string
  createdAt: string
}

interface HistoryItem {
  type: 'order' | 'bill'
  data: Order | Bill
  expanded?: boolean
}

const Profile: React.FC = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [paidBills, setPaidBills] = useState<Bill[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [showBillPaidPopup, setShowBillPaidPopup] = useState(false)
  const [lastPaidBill, setLastPaidBill] = useState<Bill | null>(null)
  const [previousPaidBillCount, setPreviousPaidBillCount] = useState(0)

  const calculateTotal = (items: Order['items']) => {
    return items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0)
  }

  useEffect(() => {
    const fetchData = () => {
      const userId = user?.id
      console.log('Fetching data for user:', userId)
      if (userId) {
        // Fetch orders
        fetch(`${import.meta.env.VITE_API_URL}/api/orders/user/${userId}`)
          .then(res => res.json())
          .then(data => {
            console.log('Fetched orders data:', data)
            setOrders(data)
          })
          .catch(err => console.error('Error fetching orders:', err))

        // Fetch paid bills
        fetch(`${import.meta.env.VITE_API_URL}/api/bills/paid/${userId}`)
          .then(res => res.json())
          .then(data => {
            console.log('Fetched paid bills data:', data)
            // Check if a new bill was paid
            if (data.length > previousPaidBillCount && previousPaidBillCount > 0) {
              // Find the newest bill
              const newestBill = data.sort((a: Bill, b: Bill) => 
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              )[0]
              setLastPaidBill(newestBill)
              setShowBillPaidPopup(true)
              // Auto-hide popup after 5 seconds
              setTimeout(() => setShowBillPaidPopup(false), 5000)
            }
            setPreviousPaidBillCount(data.length)
            setPaidBills(data)
          })
          .catch(err => console.error('Error fetching paid bills:', err))
          .finally(() => setLoading(false))
      } else {
        console.log('No user found, skipping fetch')
        setLoading(false)
      }
    }

    fetchData() // initial fetch

    const interval = setInterval(fetchData, 5000) // poll every 5 seconds for faster updates

    return () => clearInterval(interval) // cleanup
  }, [user, previousPaidBillCount])

  const currentOrders = orders.filter(order => order.orderStatus !== 'DELIVERED')
  const previousOrders = orders.filter(order => order.orderStatus === 'DELIVERED')
  
  const historyItems: HistoryItem[] = [
    ...previousOrders.map(order => ({ type: 'order' as const, data: order as Order | Bill })),
    ...paidBills.map(bill => ({ type: 'bill' as const, data: bill as Order | Bill }))
  ].sort((a, b) => new Date(b.data.createdAt).getTime() - new Date(a.data.createdAt).getTime())

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status.toUpperCase()) {
      case 'PENDING':
        return <FaClock className="text-warning" />
      case 'PREPARING':
        return <FaUtensils className="text-info" />
      case 'OUT_FOR_DELIVERY':
        return <FaMotorcycle className="text-primary" />
      case 'DELIVERED':
        return <FaCheckCircle className="text-success" />
      case 'PAID':
        return <FaCheckCircle className="text-success" />
      default:
        return <FaBox className="text-secondary" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'PENDING':
        return '#ffc107'
      case 'PREPARING':
        return '#17a2b8'
      case 'OUT_FOR_DELIVERY':
        return '#007bff'
      case 'DELIVERED':
        return '#28a745'
      case 'PAID':
        return '#28a745'
      default:
        return '#6c757d'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    } else {
      return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) + 
             `, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    }
  }

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-4" style={{ background: 'linear-gradient(to bottom, #fffaf4, #fff3e0)', minHeight: '100vh', maxWidth: '600px' }}>
      {/* Bill Paid Popup Notification */}
      {showBillPaidPopup && lastPaidBill && (
        <div className="position-fixed top-0 start-50 translate-middle-x mt-3" style={{ zIndex: 1050, width: '90%', maxWidth: '400px' }}>
          <div className="card border-0 shadow-lg" style={{ borderRadius: '16px', background: 'linear-gradient(135deg, #28a745, #20c997)' }}>
            <div className="card-body text-white text-center py-4">
              <FaCheckCircle size={48} className="mb-3" />
              <h5 className="fw-bold mb-2">🎉 Bill Paid Successfully!</h5>
              <p className="mb-2 small">Your bill #{lastPaidBill._id.slice(-6)} has been marked as paid</p>
              <p className="mb-0 fw-bold">Amount: ₹{lastPaidBill.totalAmount.toFixed(2)}</p>
              <button 
                className="btn btn-light btn-sm mt-3 px-4"
                onClick={() => setShowBillPaidPopup(false)}
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="text-center mb-4">
        <h1 className="h3 fw-bold" style={{
          background: 'linear-gradient(90deg, #FF6A00, #FF9900)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          My Profile
        </h1>
      </div>

      {/* User Info Card - Compact */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '16px', overflow: 'hidden' }}>
        <div className="card-body p-3">
          {user ? (
            <>
              <div className="d-flex align-items-center gap-3">
                <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center" 
                     style={{ width: '56px', height: '56px' }}>
                  <FaUser className="text-white" size={24} />
                </div>
                <div className="flex-grow-1">
                  <h5 className="mb-0 fw-bold">{user.name}</h5>
                  <small className="text-muted">{user.email}</small>
                </div>
                <button
                  className="btn btn-outline-danger btn-sm rounded-pill px-3"
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                >
                  <FaSignOutAlt className="me-1" /> Logout
                </button>
              </div>
              <div className="row g-2 mt-2">
                <div className="col-6">
                  <div className="bg-light rounded-3 p-2 d-flex align-items-center gap-2">
                    <FaPhone className="text-primary" size={14} />
                    <small className="text-truncate">{user.phone}</small>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-3">
              <p className="text-muted mb-0 small">No user information available</p>
            </div>
          )}
        </div>
      </div>

      {/* Current Orders - Active Orders Section */}
      {currentOrders.length > 0 && (
        <div className="mb-4">
          <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
            <FaShoppingBag className="text-warning" />
            Active Orders
            <span className="badge bg-warning text-dark rounded-pill">{currentOrders.length}</span>
          </h6>
          <div className="d-flex flex-column gap-3">
            {currentOrders.map(order => (
              <div key={order._id} className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
                <div className="card-body p-3">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <span className="badge rounded-pill px-3 py-1" 
                            style={{ background: getStatusColor(order.orderStatus), color: 'white' }}>
                        {getStatusIcon(order.orderStatus)}
                        <span className="ms-1">{order.orderStatus}</span>
                      </span>
                    </div>
                    <small className="text-muted">{formatDate(order.createdAt)}</small>
                  </div>
                  <div className="d-flex gap-2 mb-2 flex-wrap">
                    {order.items.slice(0, 3).map((item, idx) => (
                      <span key={idx} className="badge bg-light text-dark rounded-pill px-2 py-1">
                        {item.name} x{item.quantity}
                      </span>
                    ))}
                    {order.items.length > 3 && (
                      <span className="badge bg-light text-muted rounded-pill px-2 py-1">
                        +{order.items.length - 3} more
                      </span>
                    )}
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-primary">₹{(order.total || calculateTotal(order.items)).toFixed(2)}</span>
                    <button 
                      className="btn btn-sm btn-outline-primary rounded-pill px-3"
                      onClick={() => navigate('/order-tracking')}
                    >
                      Track Order
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order History - Zepto/Swiggy Style */}
      <div className="mb-4">
        <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
          <FaHistory className="text-success" />
          Order History
        </h6>
        
        {historyItems.length === 0 ? (
          <div className="text-center py-5">
            <div className="rounded-circle bg-light d-inline-flex align-items-center justify-content-center mb-3" 
                 style={{ width: '80px', height: '80px' }}>
              <FaReceipt size={32} className="text-muted" />
            </div>
            <p className="text-muted mb-0">No order history yet</p>
            <small className="text-muted">Your past orders will appear here</small>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {historyItems.map(item => {
              const isExpanded = expandedItems.has(item.type === 'order' ? (item.data as Order)._id : (item.data as Bill)._id)
              
              if (item.type === 'order') {
                const order = item.data as Order
                return (
                  <div key={order._id} className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
                    {/* Order Header - Clickable */}
                    <div 
                      className="card-body p-3 cursor-pointer"
                      onClick={() => toggleExpand(order._id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <FaShoppingBag className="text-success" size={14} />
                            <span className="fw-semibold">Order #{order._id.slice(-6)}</span>
                            <span className="badge rounded-pill px-2 py-0" 
                                  style={{ background: '#e8f5e9', color: '#2e7d32', fontSize: '0.7rem' }}>
                              Delivered
                            </span>
                          </div>
                          <small className="text-muted">{formatDate(order.createdAt)}</small>
                        </div>
                        <div className="text-end">
                          <div className="fw-bold text-primary">₹{(order.total || calculateTotal(order.items)).toFixed(2)}</div>
                          <small className="text-muted">{order.items.length} items</small>
                        </div>
                        <div className="ms-2">
                          {isExpanded ? <FaChevronUp className="text-muted" /> : <FaChevronDown className="text-muted" />}
                        </div>
                      </div>
                    </div>
                    
                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="border-top px-3 py-2" style={{ background: '#fafafa' }}>
                        <div className="mb-2">
                          <small className="text-muted fw-semibold">Order Items:</small>
                        </div>
                        {order.items.map((item, idx) => (
                          <div key={idx} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge bg-light text-dark rounded-circle" 
                                    style={{ width: '24px', height: '24px', fontSize: '0.7rem' }}>
                                {item.quantity}
                              </span>
                              <span className="small">{item.name}</span>
                            </div>
                            <span className="small text-muted">₹{(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="d-flex justify-content-between pt-2 fw-bold">
                          <span>Total</span>
                          <span className="text-primary">₹{(order.total || calculateTotal(order.items)).toFixed(2)}</span>
                        </div>
                        <button 
                          className="btn btn-outline-primary btn-sm w-100 mt-3 rounded-pill"
                          onClick={(e) => {
                            e.stopPropagation()
                            // Reorder functionality can be added here
                          }}
                        >
                          Reorder
                        </button>
                      </div>
                    )}
                  </div>
                )
              } else {
                const bill = item.data as Bill
                return (
                  <div key={bill._id} className="card border-0 shadow-sm" style={{ borderRadius: '12px' }}>
                    {/* Bill Header - Clickable */}
                    <div 
                      className="card-body p-3 cursor-pointer"
                      onClick={() => toggleExpand(bill._id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <FaReceipt className="text-primary" size={14} />
                            <span className="fw-semibold">Bill #{bill._id.slice(-6)}</span>
                            <span className="badge rounded-pill px-2 py-0" 
                                  style={{ background: '#e3f2fd', color: '#1565c0', fontSize: '0.7rem' }}>
                              Paid
                            </span>
                          </div>
                          <small className="text-muted">{formatDate(bill.createdAt)}</small>
                        </div>
                        <div className="text-end">
                          <div className="fw-bold text-primary">₹{bill.totalAmount.toFixed(2)}</div>
                          <small className="text-muted">{bill.items.length} items</small>
                        </div>
                        <div className="ms-2">
                          {isExpanded ? <FaChevronUp className="text-muted" /> : <FaChevronDown className="text-muted" />}
                        </div>
                      </div>
                    </div>
                    
                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="border-top px-3 py-2" style={{ background: '#fafafa' }}>
                        <div className="mb-2">
                          <small className="text-muted fw-semibold">Bill Details:</small>
                        </div>
                        {bill.items.map((item, idx) => (
                          <div key={idx} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge bg-light text-dark rounded-circle" 
                                    style={{ width: '24px', height: '24px', fontSize: '0.7rem' }}>
                                {item.quantity}
                              </span>
                              <span className="small">{item.name}</span>
                            </div>
                            <span className="small text-muted">₹{(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="mt-2 pt-2">
                          <div className="d-flex justify-content-between small text-muted mb-1">
                            <span>Subtotal</span>
                            <span>₹{(bill.subtotal || bill.items.reduce((sum, item) => sum + item.price * item.quantity, 0)).toFixed(2)}</span>
                          </div>
                          <div className="d-flex justify-content-between small text-muted mb-1">
                            <span>Delivery Fee</span>
                            <span>₹{(bill.deliveryFee || 2.99).toFixed(2)}</span>
                          </div>
                          <div className="d-flex justify-content-between small text-muted mb-1">
                            <span>Tax</span>
                            <span>₹{(bill.tax || bill.items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 0.08).toFixed(2)}</span>
                          </div>
                          <div className="d-flex justify-content-between pt-2 border-top fw-bold">
                            <span>Total Paid</span>
                            <span className="text-success">₹{bill.totalAmount.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="alert alert-success py-2 mt-3 mb-0 small text-center" style={{ borderRadius: '8px' }}>
                          <FaCheckCircle className="me-1" /> Payment completed successfully
                        </div>
                      </div>
                    )}
                  </div>
                )
              }
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
