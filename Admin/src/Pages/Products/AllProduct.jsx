import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const resolveImageSrc = (img) => {
  if (!img || typeof img !== "string") return "";
  return img.includes("cloudinary")
    ? img
    : `https://api.assortsmachinetools.com/${img}`;
};

const AllProduct = () => {
  const [data, setData] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const getApiData = async (page = currentPage, search = debouncedSearch, signal) => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        page: String(page),
        limit: String(itemsPerPage),
      });
      if (search) query.set("search", search);

      const res = await axios.get(
        `https://api.assortsmachinetools.com/api/product?${query.toString()}`,
        { signal }
      );
      setData(Array.isArray(res.data?.data) ? res.data.data : []);
      setTotalPages(res.data?.pagination?.totalPages || 1);
    } catch (error) {
      if (!axios.isCancel(error)) {
        console.log(error);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  const deleteRecord = async (_id) => {
    try {
      let res = await axios.delete("https://api.assortsmachinetools.com/api/product/" + _id);
      if (res.status === 200) {
        toast.success("Product deleted successfully");
        getApiData(currentPage, debouncedSearch);
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    getApiData(currentPage, debouncedSearch, controller.signal);
    return () => controller.abort();
  }, [currentPage, debouncedSearch]);

  const indexOfFirstItem = (currentPage - 1) * itemsPerPage;
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <>
      <ToastContainer />
      <div className="bread">
        <div className="head">
          <h4>All Product List </h4>
        </div>
        <div className="links">
          <Link to="/add-product" className="add-new">
            Add New <i className="fa-solid fa-plus"></i>
          </Link>
        </div>
      </div>

      <div className="filteration">
        <div className="selects"></div>
        <div className="search">
          <label htmlFor="search">Search </label> &nbsp;
          <input
            type="text"
            name="search"
            id="search"
            value={searchInput}
            placeholder="Name, SKU, category..."
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      <section className="d-table ">
        <table className="table table-bordered table-striped table-hover">
          <thead>
            <tr>
              <th scope="col">Sr.No.</th>
              <th scope="col" style={{ width: "300px" }}>Product Name</th>
              <th scope="col">Category</th>
              <th scope="col">Subcategory</th>
              <th scope="col">Image1</th>
              <th scope="col">SKU</th>
              <th scope="col">Edit</th>
              <th scope="col">Delete</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center" }}>Loading products...</td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center" }}>No products found</td>
              </tr>
            ) : (
              data.map((item, index) => (
                <tr key={item._id || index}>
                  <td>{indexOfFirstItem + index + 1}</td>
                  <td>{item.productname}</td>
                  <td>{item.categoryname}</td>
                  <td>{item.subcategoryName}</td>
                  <td>
                    {item.image1 ? (
                      <a
                        href={resolveImageSrc(item.image1)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          src={resolveImageSrc(item.image1)}
                          alt=""
                          style={{ height: 50 }}
                        />
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{item.sku || "—"}</td>
                  <td>
                    <Link className="bt edit" to={`/edit-product/${item._id}`}>
                      Edit <i className="fa-solid fa-pen-to-square"></i>
                    </Link>
                  </td>
                  <td>
                    <Link
                      className="bt delete"
                      onClick={() => deleteRecord(item._id)}
                    >
                      Delete <i className="fa-solid fa-trash"></i>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination
          totalPages={totalPages}
          paginate={paginate}
          currentPage={currentPage}
        />
      </section>
    </>
  );
};

const Pagination = ({ totalPages, paginate, currentPage }) => {
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }

  return (
    <nav>
      <ul className="pagination">
        {pageNumbers.map((number) => (
          <li
            key={number}
            className={`page-item ${currentPage === number ? "active" : ""}`}
          >
            <Link
              onClick={() => paginate(number)}
              to="/all-products"
              className="page-link"
            >
              {number}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default AllProduct;
