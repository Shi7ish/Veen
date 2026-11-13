import React, { useState } from "react";
import { assets } from "../assets/assets";
import axios from "axios";
import { BackendURL } from "../App";
import { toast } from "react-toastify";

const Add = ({ token }) => {
  const [image1, setImage1] = useState(false);
  const [image2, setImage2] = useState(false);
  const [image3, setImage3] = useState(false);
  const [image4, setImage4] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Footwear");
  const [subCategory, setSubCategory] = useState("Sneakers");
  const [customSizeInput, setCustomSizeInput] = useState("");
  const [sizes, setSizes] = useState(["Standard"]);
  const [bestseller, setBestseller] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggleSize = (sizeVal) => {
    setSizes((prev) =>
      prev.includes(sizeVal) ? prev.filter((item) => item !== sizeVal) : [...prev, sizeVal]
    );
  };

  const handleAddCustomSize = (e) => {
    e.preventDefault();
    if (customSizeInput.trim() && !sizes.includes(customSizeInput.trim())) {
      setSizes((prev) => [...prev, customSizeInput.trim()]);
      setCustomSizeInput("");
    }
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("name", name);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      formData.append("subCategory", subCategory);
      formData.append("bestseller", bestseller);
      formData.append("sizes", JSON.stringify(sizes.length > 0 ? sizes : ["Standard"]));

      image1 && formData.append("image1", image1[0]);
      image2 && formData.append("image2", image2[0]);
      image3 && formData.append("image3", image3[0]);
      image4 && formData.append("image4", image4[0]);

      const response = await axios.post(
        BackendURL + '/api/product/add',
        formData,
        { headers: { token } }
      );

      if (response.data.success) {
        toast.success(response.data.message || "Product added successfully!");
        setName('');
        setDescription('');
        setPrice('');
        setSizes(["Standard"]);
        setImage1(false);
        setImage2(false);
        setImage3(false);
        setImage4(false);
      } else {
        toast.error(response.data.message || "Failed to add product");
      }
    } catch (error) {
      console.error("Add product error:", error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmitHandler} className="flex flex-col w-full items-start gap-4 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Add New Product</h2>
        <p className="text-xs text-gray-500">Create a manual product across any category.</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Upload Product Images</p>
        <div className="flex gap-3">
          <label htmlFor="image1" className="cursor-pointer">
            <img className="w-20 h-20 object-cover border rounded" src={!image1 ? assets.upload_area : URL.createObjectURL(image1[0])} alt="" />
            <input onChange={(e) => setImage1(e.target.files)} type="file" id="image1" hidden accept="image/*" />
          </label>
          <label htmlFor="image2" className="cursor-pointer">
            <img className="w-20 h-20 object-cover border rounded" src={!image2 ? assets.upload_area : URL.createObjectURL(image2[0])} alt="" />
            <input onChange={(e) => setImage2(e.target.files)} type="file" id="image2" hidden accept="image/*" />
          </label>
          <label htmlFor="image3" className="cursor-pointer">
            <img className="w-20 h-20 object-cover border rounded" src={!image3 ? assets.upload_area : URL.createObjectURL(image3[0])} alt="" />
            <input onChange={(e) => setImage3(e.target.files)} type="file" id="image3" hidden accept="image/*" />
          </label>
          <label htmlFor="image4" className="cursor-pointer">
            <img className="w-20 h-20 object-cover border rounded" src={!image4 ? assets.upload_area : URL.createObjectURL(image4[0])} alt="" />
            <input onChange={(e) => setImage4(e.target.files)} type="file" id="image4" hidden accept="image/*" />
          </label>
        </div>
      </div>

      <div className="w-full">
        <p className="mb-1 text-sm font-medium text-gray-700">Product Title / Name</p>
        <input
          onChange={(e) => setName(e.target.value)}
          value={name}
          className="w-full px-3 py-2 border rounded text-sm focus:outline-none focus:border-black"
          type="text"
          placeholder="e.g. All-Weather Merino Wool Sneaker"
          required
        />
      </div>

      <div className="w-full">
        <p className="mb-1 text-sm font-medium text-gray-700">Description</p>
        <textarea
          onChange={(e) => setDescription(e.target.value)}
          value={description}
          rows={3}
          className="w-full px-3 py-2 border rounded text-sm focus:outline-none focus:border-black"
          placeholder="Product details, materials, features..."
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Category</p>
          <input
            list="category-suggestions"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 border rounded text-sm bg-white"
            placeholder="e.g. Footwear"
            required
          />
          <datalist id="category-suggestions">
            <option value="Footwear" />
            <option value="Electronics" />
            <option value="Beauty & Cosmetics" />
            <option value="Apparel" />
            <option value="Home & Living" />
            <option value="Accessories" />
            <option value="Fitness" />
          </datalist>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Sub-Category / Type</p>
          <input
            value={subCategory}
            onChange={(e) => setSubCategory(e.target.value)}
            className="w-full px-3 py-2 border rounded text-sm bg-white"
            placeholder="e.g. Running Shoes"
            required
          />
        </div>

        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Price ($)</p>
          <input
            onChange={(e) => setPrice(e.target.value)}
            value={price}
            className="w-full px-3 py-2 border rounded text-sm"
            type="number"
            min={0}
            step="0.01"
            placeholder="99.99"
            required
          />
        </div>
      </div>

      {/* Sizes / Variants */}
      <div className="w-full">
        <p className="mb-2 text-sm font-medium text-gray-700">Options / Sizes / Variants</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {["Standard", "S", "M", "L", "XL", "7", "8", "9", "10", "11", "12"].map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => toggleSize(s)}
              className={`px-3 py-1 text-xs rounded border transition cursor-pointer ${
                sizes.includes(s)
                  ? "bg-black text-white border-black font-semibold"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Custom size input */}
        <div className="flex items-center gap-2 max-w-sm">
          <input
            type="text"
            placeholder="Add custom option (e.g. Red, 256GB)"
            value={customSizeInput}
            onChange={(e) => setCustomSizeInput(e.target.value)}
            className="flex-1 px-3 py-1.5 border rounded text-xs"
          />
          <button
            type="button"
            onClick={handleAddCustomSize}
            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-xs rounded font-medium cursor-pointer"
          >
            + Add
          </button>
        </div>

        {sizes.length > 0 && (
          <p className="text-xs text-gray-500 mt-2">
            Selected: <span className="font-semibold text-gray-700">{sizes.join(", ")}</span>
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          onChange={(e) => setBestseller(e.target.checked)}
          checked={bestseller}
          type="checkbox"
          id="bestseller"
          className="w-4 h-4 cursor-pointer accent-black"
        />
        <label className="cursor-pointer text-sm text-gray-700" htmlFor="bestseller">
          Mark as Bestseller / Featured
        </label>
      </div>

      <button
        disabled={loading}
        className="w-44 py-3 border border-black bg-black text-white hover:bg-gray-800 transition rounded text-sm font-medium cursor-pointer disabled:bg-gray-400"
        type="submit"
      >
        {loading ? "Adding Product..." : "Add Product"}
      </button>
    </form>
  );
};

export default Add;
