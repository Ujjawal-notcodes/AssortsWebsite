import React, { useEffect, useState } from "react";
import { Container, Grid, Modal, Typography } from "@mui/material";
import "../CategoryPage/categoryPage.css";
import KeyboardDoubleArrowRightIcon from "@mui/icons-material/KeyboardDoubleArrowRight";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import PhoneInput from "react-phone-input-2";
import { isValidPhoneNumber } from "libphonenumber-js";
import { getCategories, getSubcategories } from "../../utils/catalogCache";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { HotProductsSkeleton, ProductGridSkeleton } from "../../Component/Skeletons/ProductSkeleton";

const CategoryPage = () => {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  const navigateToProduct = (id) => {
    navigate(`/our-category/category/product-name/${id}`);
  };

  useEffect(() => {
    let active = true;

    getSubcategories()
      .then((newData) => {
        if (!active) return;
        const groupedData = newData.reduce((acc, item) => {
          if (!acc[item.categoryname]) {
            acc[item.categoryname] = [];
          }
          acc[item.categoryname].push(item);
          return acc;
        }, {});

        const groupedArray = Object.keys(groupedData)
          .map((key) => ({
            name: key,
            items: groupedData[key],
          }))
          .reverse();

        setCategories(groupedArray);
      })
      .catch((error) => {
        console.log(error);
      });

    getCategories()
      .then((catData) => {
        if (!active) return;
        setData(catData);
      })
      .catch((error) => {
        console.log(error);
      })
      .finally(() => {
        if (active) setCatLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleMouseEnter = (index) => {
    setActiveCategory(index);
  };

  const handleMouseLeave = () => {
    setActiveCategory(null);
  };

  const handleOpenModal = (product) => {
    setSelectedProduct(product);
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
  };

  const [newProduct, setNewProduct] = useState([]);
  const [hotLoading, setHotLoading] = useState(true);
  const [hotPage, setHotPage] = useState(1);
  const [hotHasNext, setHotHasNext] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setHotLoading(true);

    axios
      .get("https://api.assortsmachinetools.com/api/hot-product?page=1&limit=12", {
        signal: controller.signal,
      })
      .then((res) => {
        if (res.status === 200) {
          const rows = Array.isArray(res.data?.data) ? res.data.data : [];
          setNewProduct(rows);
          setHotPage(1);
          setHotHasNext(Boolean(res.data?.pagination?.hasNextPage));
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.log(error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHotLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const handleNext = async () => {
    const nextIdx = currentIndex + 2;
    if (nextIdx < newProduct.length) {
      setCurrentIndex(nextIdx);
      return;
    }

    if (hotHasNext) {
      try {
        const nextPage = hotPage + 1;
        const res = await axios.get(
          `https://api.assortsmachinetools.com/api/hot-product?page=${nextPage}&limit=12`
        );
        const moreRows = Array.isArray(res.data?.data) ? res.data.data : [];
        if (moreRows.length > 0) {
          setNewProduct((prev) => [...prev, ...moreRows]);
          setHotPage(nextPage);
          setHotHasNext(Boolean(res.data?.pagination?.hasNextPage));
          setCurrentIndex(nextIdx);
        } else {
          setHotHasNext(false);
        }
      } catch (error) {
        console.log(error);
      }
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 2);
    }
  };

  const displayedProducts = newProduct.slice(currentIndex, currentIndex + 2);

  // ====== Enquiry form Modal =======
  const [openEnquiryModal, setOpenEnquiryModal] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    productName: "",
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    try {
      if (!isValidPhoneNumber(enquiryForm.phone)) {
        toast.error("Please enter a valid phone number.");
        return;
      }
      let res = await axios.post(
        "https://api.assortsmachinetools.com/api/create-enquiry",
        enquiryForm
      );
      if (res.status === 200) {
        toast.success("Enquiry sent successfully");
        setOpenEnquiryModal(false);
        setEnquiryForm({
          productName: "",
          name: "",
          email: "",
          phone: "",
          message: "",
        });
      } else {
        toast.error("Failed to send enquiry");
      }
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <Container maxWidth="xl">
      <Typography
        mt={2}
        style={{
          textAlign: "center",
          color: "rgb(18 80 141)",
          fontFamily: "poppins",
          fontWeight: "600",
          margin: "0",
          padding: "1rem",
        }}
        mb={2}
        sx={{ fontSize: { xs: "25px", md: "30px", sm: "30px" } }}
      >
        Category
      </Typography>
      <Grid container spacing={3}>
        {/* Sidebar with categories and subcategories */}
        <Grid item md={3} xs={12}>
          <div className="sidebar" onMouseLeave={handleMouseLeave}>
            {categories.map((category, index) => (
              <div
                key={category.name || index}
                className="sidebar-category"
                onMouseEnter={() => handleMouseEnter(index)}
              >
                {category.name}
                {activeCategory === index && (
                  <ul className="sidebar-items">
                    {category.items.map((item, idx) => (
                      <li key={item._id || idx}>
                        <KeyboardDoubleArrowRightIcon />
                        <Link
                          to={`/our-category/subcategory-product/${item.subcategoryName}`}
                        >
                          {item.subcategoryName}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Grid>

        {/* Main content area with category cards */}
        <Grid item md={7} xs={12}>
          <div style={{ backgroundColor: "white" }}>
            <div>
              <Container>
                {catLoading ? (
                  <ProductGridSkeleton count={6} md={4} />
                ) : (
                  <Grid container spacing={2}>
                    {data.map((item, index) => (
                      <Grid item xs={6} sm={6} md={4} key={item._id || index}>
                        <article className="card">
                          <Link to={`/our-category/${item.categoryname}`}>
                            <div className="card__img">
                              <img
                                src={getOptimizedImageUrl(item.image, { width: 400 })}
                                alt={item.categoryname}
                                loading="lazy"
                                decoding="async"
                              />
                            </div>

                            <div className="card__name">
                              <p style={{ margin: "0" }}>
                                {item.categoryname.length > 15
                                  ? `${item.categoryname.substring(0, 15)}...`
                                  : item.categoryname}
                              </p>
                            </div>
                            <div
                              className="CardContentBottom"
                              style={{
                                textAlign: "center",
                                position: "relative",
                                fontSize: "12px",
                              }}
                            >
                              <p className="bottomContent" style={{}}>
                                {item.categoryname.length > 50
                                  ? `${item.categoryname.substring(0, 50)}...`
                                  : item.categoryname}
                              </p>
                            </div>
                          </Link>
                        </article>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Container>
            </div>
          </div>
        </Grid>

        {/* Hot Selling Products Section */}
        <Grid item md={2} xs={12} p={0}>
          <div className="newLaunch">
            <Typography
              style={{
                textAlign: "center",
                fontFamily: "Poppins",
                fontWeight: "600",
                fontSize: "18px",
              }}
            >
              Hot Selling Products
            </Typography>

            {hotLoading ? (
              <HotProductsSkeleton count={2} />
            ) : newProduct && newProduct.length > 0 ? (
              <div>
                {displayedProducts.map((product, index) => (
                  <div
                    key={product._id || index}
                    className="productCard"
                    style={{ padding: "10px" }}
                  >
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <img
                        style={{
                          borderRadius: "10px",
                          cursor: "pointer",
                          height: "120px",
                          width: "100%",
                        }}
                        src={getOptimizedImageUrl(product.image1, { width: 320 })}
                        alt={product.productname || "Hot Selling Product"}
                        loading="lazy"
                        decoding="async"
                        onClick={() => handleOpenModal(product)}
                      />
                    </div>
                    <p style={{ textAlign: "center", margin: "10px 0" }}>
                      {product.productname.slice(0, 15)}...
                    </p>
                    <div className="launch-buttons">
                      <button
                        className="viewButton"
                        onClick={() => navigateToProduct(product._id)}
                      >
                        View
                      </button>
                      <button
                        className="viewButton"
                        onClick={() => {
                          setOpenEnquiryModal(true);
                          setEnquiryForm((prev) => ({
                            ...prev,
                            productName: product.productname,
                          }));
                        }}
                      >
                        Enquiry Now
                      </button>{" "}
                    </div>
                  </div>
                ))}

                {/* Navigation Buttons */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: "10px",
                  }}
                >
                  <button
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    style={{
                      marginRight: "10px",
                      backgroundColor: "#181D45",
                      color: "White",
                      padding: "8px 16px",
                      borderRadius: "5px",
                      cursor: currentIndex === 0 ? "not-allowed" : "pointer",
                    }}
                  >
                    Prev
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={currentIndex + 2 >= newProduct.length && !hotHasNext}
                    style={{
                      backgroundColor: "#181D45",
                      color: "White",
                      padding: "8px 16px",
                      borderRadius: "5px",
                      cursor:
                        currentIndex + 2 >= newProduct.length && !hotHasNext
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ textAlign: "center", margin: "20px" }}>
                No Products Available
              </p>
            )}

            {/* Modal Component */}
            <Modal
              open={openModal}
              onClose={handleCloseModal}
              aria-labelledby="product-modal-title"
              aria-describedby="product-modal-description"
            >
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  backgroundColor: "white",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                  borderRadius: "10px",
                  padding: "20px",
                  maxWidth: "80vw",
                  maxHeight: "80vh",
                  width: "700px",
                  overflow: "auto",
                }}
              >
                {selectedProduct && (
                  <img
                    src={getOptimizedImageUrl(selectedProduct.image1, { width: 900 })}
                    alt={selectedProduct.productname || "Product"}
                    style={{
                      width: "100%",
                      maxHeight: "60vh",
                      objectFit: "contain",
                      borderRadius: "10px",
                    }}
                  />
                )}
              </div>
            </Modal>

            {/* ==== Enquiry Form Modal ======= */}
            <Modal
              open={openEnquiryModal}
              onClose={() => setOpenEnquiryModal(false)}
              aria-labelledby="enquiry-modal-title"
            >
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  backgroundColor: "white",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                  borderRadius: "10px",
                  padding: "30px",
                  borderTop: "5px solid rgb(24, 29, 69)",
                  borderBottom: "5px solid rgb(24, 29, 69)",
                  width: "100%",
                  maxWidth: "500px",
                }}
              >
                <Typography variant="h5" gutterBottom align="center">
                  Enquiry Form
                </Typography>

                <form onSubmit={handleEnquirySubmit}>
                  <div style={{ marginBottom: "15px" }}>
                    <label>Product Name</label>
                    <input
                      type="text"
                      name="productName"
                      value={enquiryForm.productName}
                      disabled
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "5px",
                        fontWeight: "bold",
                        color: "black",
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                    <label>Your Name</label>
                    <input
                      type="text"
                      required
                      name="name"
                      value={enquiryForm.name}
                      onChange={(e) =>
                        setEnquiryForm({ ...enquiryForm, name: e.target.value })
                      }
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "5px",
                        color: "black",
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                    <label>Email</label>
                    <input
                      type="email"
                      required
                      name="email"
                      value={enquiryForm.email}
                      onChange={(e) =>
                        setEnquiryForm({
                          ...enquiryForm,
                          email: e.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "5px",
                        color: "black",
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                    <label>Phone</label>
                    <PhoneInput
                      country={"in"}
                      value={enquiryForm.phone}
                      onChange={(value) =>
                        setEnquiryForm((prev) => ({ ...prev, phone: "+" + value }))
                      }
                      specialLabel=""
                      inputStyle={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "5px",
                        color: "black",
                        fontSize: "16px",
                        border: "1px solid #ccc",
                      }}
                      containerStyle={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "row",
                        alignItems: "center",
                      }}
                      buttonStyle={{
                        borderRadius: "5px 0 0 5px",
                        padding: "0 0px",
                        height: "100%",
                      }}
                      inputProps={{
                        name: "phone",
                        required: true,
                        autoFocus: false,
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                    <label>Message</label>
                    <textarea
                      rows="3"
                      name="message"
                      value={enquiryForm.message}
                      onChange={(e) =>
                        setEnquiryForm({
                          ...enquiryForm,
                          message: e.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "5px",
                        color: "black",
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      width: "100%",
                      padding: "15px",
                      backgroundColor: "rgb(24, 29, 69)",
                      color: "white",
                      border: "none",
                      borderRadius: "5px",
                      cursor: "pointer",
                    }}
                  >
                    Send Enquiry
                  </button>
                </form>
              </div>
            </Modal>
          </div>
        </Grid>
      </Grid>
    </Container>
  );
};

export default CategoryPage;
