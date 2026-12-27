
import React from "react";

function Receipt({ bill, shop }) {
  if (!bill) return null;

  return (
    <div className="receipt">
      <div className="receipt-header">
        <h2>{shop?.name || "I CARE OPTICALS"}</h2>
        <p>{shop?.address || ""}</p>
        <p>{shop?.phone || ""}</p>
        <h3>SALES RECEIPT</h3>
      </div>

      <div className="receipt-divider" />

      <p>Bill No: {bill.bill_number}</p>
      <p>Date: {new Date(bill.created_at).toLocaleString("en-IN")}</p>
      <p>Customer: {bill.customer_name || "Walk-in Customer"}</p>
      <p>Phone: {bill.customer_phone || "-"}</p>

      <div className="receipt-divider" />

      <table className="receipt-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items?.map((item, index) => (
            <tr key={index}>
              <td>{item.product_name}</td>
              <td>{item.quantity}</td>
              <td>₹{Number(item.line_total).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="receipt-divider" />

      <p>Subtotal: ₹{Number(bill.subtotal).toFixed(2)}</p>
      <p>Discount: ₹{Number(bill.discount).toFixed(2)}</p>
      <h3>Grand Total: ₹{Number(bill.grand_total).toFixed(2)}</h3>

      <div className="receipt-divider" />
      <p className="receipt-thanks">Thank you! Visit Again.</p>
    </div>
  );
}

export default Receipt;
