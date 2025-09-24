import React, { useState, useEffect, useRef } from "react";
import Nav from "../home/Nav";
import SideBar from "./SideBar";
import { FaPlug, FaHeart, FaRegHeart } from "react-icons/fa";
import { AnimatePresence } from "framer-motion";
import ViewDocApi from "./APi/ViewDocApi";
import axios from "axios";
import SavedItemsPopup from "../popups/SavedItemsPopup";

const HomeApi = () => {
  const [sideBar, setSidebar] = useState(true);
  const [viewApiId, setViewApiId] = useState(null);
  const [api, setApi] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("Popular");
  const [searchQuery, setSearchQuery] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // ✅ Initialize favorites as empty array
  const [favorites, setFavorites] = useState([]);
  const [userId, setUserId] = useState(null);
  const [showSavedPopup, setShowSavedPopup] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch logged-in user + favorites
  useEffect(() => {
    const fetchUserAndFavorites = async () => {
      try {
        const userRes = await axios.get("/api/user/user", { withCredentials: true });
        setUserId(userRes.data._id);

        const favRes = await axios.get(`/api/store/${userRes.data._id}`);
        // ✅ Safe mapping to prevent undefined
        const apiFavorites = favRes.data?.apis?.map((item) => item._id) || [];
        setFavorites(apiFavorites);
      } catch (err) {
        console.error("User fetch error:", err.message);
        setFavorites([]); // fallback
      }
    };
    fetchUserAndFavorites();
  }, []);

  // Fetch APIs
  useEffect(() => {
    const fetchApi = async () => {
      try {
        const res = await axios.get("/api/rApi/showApi");
        setApi(res.data);
      } catch (err) {
        console.error("API fetch error:", err.message);
      }
    };
    fetchApi();
  }, []);

  // Close dropdown if click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const categories = ["Popular", "All", ...new Set(api.map((item) => item.category))];

  let filteredApis =
    selectedCategory === "Popular"
      ? api.filter((item) => item.popular)
      : selectedCategory === "All"
      ? api
      : api.filter((item) => item.category === selectedCategory);

  if (searchQuery.trim() !== "") {
    filteredApis = filteredApis.filter(
      (item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  const filteredCategories = categories.filter((cat) =>
    cat.toLowerCase().includes(categorySearch.toLowerCase())
  );

  // Toggle favorite with backend
  const toggleFavorite = async (apiId) => {
    if (!userId) return;

    try {
      // ✅ Safe check
      const safeFavorites = Array.isArray(favorites) ? favorites : [];

      if (safeFavorites.includes(apiId)) {
        const res = await axios.delete("/api/store/removeApi", {
          data: { userId, apiId },
          withCredentials: true,
        });
        if (res.status === 200) {
          setFavorites((prev) => prev.filter((id) => id !== apiId));
        }
      } else {
        const res = await axios.post(
          "/api/store/addApi",
          { userId, apiId },
          { withCredentials: true }
        );
        if (res.status === 200) {
          setFavorites((prev) => [...(prev || []), apiId]);
        }
      }
    } catch (err) {
      console.error("Favorite toggle error:", err.response?.data?.error || err.message);
    }
  };

  return (
    <div className="bg-gray-100 dark:bg-gray-900 text-black dark:text-white overflow-hidden">
      <Nav sideBar={sideBar} setSidebar={setSidebar} />
      <SideBar sideBar={sideBar} />

      <div
        className={`pt-[70px] transition-all duration-300 ease-in-out ${
          sideBar ? "pl-[220px]" : "pl-[60px]"
        } min-h-screen overflow-y-auto p-6`}
      >
        <div className="pt-10 px-4 md:px-8 pb-10">
          <div className="flex text-2xl md:text-3xl font-bold text-blue-400 mb-6  items-center gap-2">
            <FaPlug /> API's Management
          </div>

          {/* Filter + Search */}
          <div className="mt-6 flex flex-col md:flex-row justify-between gap-4 items-center">
            <div className="w-full md:w-64 relative" ref={dropdownRef}>
              <label className=" block mb-2 font-semibold text-gray-700 dark:text-gray-200">
                Filter by Category:
              </label>
              <input
                type="text"
                placeholder="Select Category..."
                value={categorySearch}
                onClick={() => setDropdownOpen(!dropdownOpen)}
                onChange={(e) => {
                  setCategorySearch(e.target.value);
                  setDropdownOpen(true);
                }}
                className="w-full px-4 py-2 rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {dropdownOpen && (
                <div className="absolute z-50 w-full max-h-48 overflow-auto mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg">
                  {filteredCategories.length > 0 ? (
                    filteredCategories.map((cat) => (
                      <div
                        key={cat}
                        className="px-4 py-2 cursor-pointer hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 transition-colors"
                        onClick={() => {
                          setSelectedCategory(cat);
                          setCategorySearch(cat);
                          setDropdownOpen(false);
                        }}
                      >
                        {cat}
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-gray-500 dark:text-gray-400">
                      No categories found
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="w-full md:w-64">
              <label className="block mb-2 font-semibold text-gray-700 dark:text-gray-200">
                Search API:
              </label>
              <input
                type="text"
                placeholder="Search in list..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* API Cards */}
          <div className="grid justify-center md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mt-10">
            {filteredApis.length > 0 ? (
              filteredApis.map((Api) => (
                <div
                  key={Api._id}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 space-y-3 hover:shadow-lg transition-all hover:scale-105 cursor-pointer"
                >
                  <div className="flex justify-between items-center border-b pb-3 border-blue-400">
                    <h3 className="font-bold text-blue-500 text-2xl">{Api.name}</h3>
                    <button onClick={() => toggleFavorite(Api._id)}>
                      {favorites.includes(Api._id) ? (
                        <FaHeart className="text-red-500 text-xl" />
                      ) : (
                        <FaRegHeart className="text-gray-400 text-xl hover:text-red-500" />
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{Api.description}</p>
                  <div className="leading-8 text-gray-700 dark:text-gray-300">
                    <strong>Language:</strong> {Api.language} <br />
                    <strong>Category:</strong> {Api.category} <br />
                    <strong>Version:</strong> {Api.version} <br />
                    <strong>License:</strong> {Api.license}
                  </div>
                  <div className="flex justify-center items-center mt-4 gap-4">
                    <button
                      className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 active:scale-95 transition-transform"
                      onClick={() => setViewApiId(Api._id)}
                    >
                      View Docs
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-10">
                <p className="text-gray-500 dark:text-gray-400 text-lg">No APIs available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {viewApiId && <ViewDocApi setShowModal={() => setViewApiId(null)} id={viewApiId} />}
        {showSavedPopup && (
          <SavedItemsPopup
            onClose={() => setShowSavedPopup(false)}
            favorites={favorites}
            setFavorites={setFavorites}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default HomeApi;
