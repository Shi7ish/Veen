import React, { useContext } from "react";
import { ShopContext } from "../context/ShopContext";
import { assets } from "../assets/assets";

// "Customized items" section of the cart page. Each customized item is its own
// line, so two designs on the same product and size never merge.
const CustomCartItems = () => {
  const { products, currency, customCartItems, updateCustomQuantity, removeCustomItem } =
    useContext(ShopContext);

  const lines = customCartItems
    .map((item) => ({
      item,
      product: products.find((p) =>
        p._id === item.productId || p.legacyCustomIds?.includes(item.productId)
      )
    }))
    .filter((line) => line.product);

  if (lines.length === 0) return null;

  const subtotal = lines.reduce(
    (sum, { item, product }) => sum + (product.customPrice ?? product.price) * item.quantity,
    0
  );

  return (
    <div className="mb-10">
      <p className="text-lg font-semibold text-gray-900 mb-1">Customized items</p>
      <p className="text-xs text-gray-500 mb-3">
        We send you a design preview to approve before anything is printed. Customized orders cannot be returned.
      </p>

      {lines.map(({ item, product }) => (
        <div
          key={item.lineId}
          className="py-4 border-t border-b text-gray-700 grid grid-cols-[4fr_0.5fr_0.5fr] sm:grid-cols-[4fr_2fr_0.5fr] items-start gap-4"
        >
          <div className="flex items-start gap-6">
            <img
              className="w-16 sm:w-20 aspect-square object-cover rounded flex-shrink-0"
              src={product.image[0]}
              alt={product.name}
            />
            <div className="min-w-0">
              <p className="text-sm sm:text-lg font-medium text-gray-900">{product.name}</p>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <p className="font-semibold text-gray-900">{currency}{product.customPrice ?? product.price}</p>
                {item.members ? (
                  <p className="px-2.5 sm:px-3 sm:py-0.5 border bg-violet-50 text-violet-700 text-xs rounded">{item.size}</p>
                ) : (
                  <p className="px-2.5 sm:px-3 sm:py-0.5 border bg-slate-50 text-xs rounded">{item.size}</p>
                )}
                <p className="px-2.5 sm:px-3 sm:py-0.5 border bg-slate-50 text-xs rounded">{item.colour}</p>
              </div>

              {item.members && item.members.length > 0 && (
                <div className="mt-2 text-xs text-gray-600 space-y-0.5">
                  {item.members.map((m) => (
                    <p key={m.label}>
                      {m.label}: <span className="text-gray-900">{m.size}</span>
                      {m.name ? <span className="text-gray-500"> · {m.name}</span> : null}
                    </p>
                  ))}
                </div>
              )}

              <div className="mt-2 text-xs text-gray-600 space-y-0.5 break-words">
                {item.designType === "ready" ? (
                  <p>Ready VEEN design: <span className="text-gray-900">{item.readyDesign}</span></p>
                ) : (
                  <>
                    {item.text && <p>Name / text: <span className="text-gray-900">{item.text}</span></p>}
                    {item.idea && <p>Idea: <span className="text-gray-900">{item.idea}</span></p>}
                  </>
                )}
              </div>

              {item.images && item.images.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {item.images.map((img) => (
                    <a key={img.publicId} href={img.url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={img.url}
                        alt="Reference"
                        className="w-12 h-12 object-cover rounded border"
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {item.members ? (
            <p className="text-xs text-gray-500 text-center">1 set</p>
          ) : (
            <input
              onChange={(e) =>
                e.target.value === "" || e.target.value === "0"
                  ? null
                  : updateCustomQuantity(item.lineId, Number(e.target.value))
              }
              className="border max-w-10 sm:max-w-20 px-1 sm:px-2 py-1 text-center"
              type="number"
              min={1}
              max={20}
              defaultValue={item.quantity}
            />
          )}
          <img
            onClick={() => removeCustomItem(item.lineId)}
            className="w-4 mr-4 sm:w-5 cursor-pointer opacity-70 hover:opacity-100"
            src={assets.bin_icon}
            alt="Remove"
          />
        </div>
      ))}

      <div className="flex justify-between items-center mt-3 text-sm">
        <p className="text-gray-500">Customized items subtotal</p>
        <p className="font-bold text-gray-900">{currency}{subtotal}</p>
      </div>
    </div>
  );
};

export default CustomCartItems;
