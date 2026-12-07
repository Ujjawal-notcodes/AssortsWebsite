import { Breadcrumbs, Container, Grid, Typography, Button } from "@mui/material";
import React, { useEffect, useState } from "react";
import "../ProductDetailPage/ProductDetail.css";
import Product from "../../Component/Product/Product";
import { Link, useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Metatag from "../../Component/MetaTags/Metatag";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { ProductDetailSkeleton } from "../../Component/Skeletons/ProductSkeleton";

const ProductDetailPage = () => {
  const { _id } = useParams();
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const navigate = useNavigate();

  const getImageUrl = (image, width) => getOptimizedImageUrl(image, { width });

  const addToCart = (product) => {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    const exists = cart.find((item) => item._id === product._id);
    if (!exists) {
      cart.push(product);
      localStorage.setItem("cart", JSON.stringify(cart));
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    axios
      .get(`https://api.assortsmachinetools.com/api/product/${_id}`, {
        signal: controller.signal,
      })
      .then((res) => {
        const productData = res.data?.data || {};
        setData(productData);
        setSelectedImage(
          productData.image2
        );
      })
      .catch((err) => {
        if (!axios.isCancel(err)) {
          setError(err);
          console.log(err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => controller.abort();
  }, [_id]);

  const handleImageClick = (image) => {
    setSelectedImage(image);
  };

  const images = [data.image1, data.image2, data.image3, data.image4].filter(
    Boolean
  );

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  const handleAddToCart = () => {
    addToCart(data);
    navigate("/addtocart");
  };

  return (
    <>
      <Metatag
        title={
          data.productname
            ? `${data.productname} - Assorts Machine Tools`
            : "Precision Machine Tools and Accessories - Quality Products by Assorts"
        }
        description={
          data.details
            ? data.details.slice(0, 160)
            : "Browse our extensive collection of precision machine tools, including lathe tool holders, rotary tables, and custom-designed accessories. Assorts offers high-quality products at competitive prices."
        }
        keyword="Precision tools, lathe tool holders, rotary tables, custom machine tools, Assorts products, milling tools, cutting tools, DIY tools"
      />

      <section className="bread">
        <div className="overlay">
          <Container>
            <nav aria-label="breadcrumb">
              <Typography variant="h2" gutterBottom>
                Our Products
              </Typography>
              <Breadcrumbs className="breadCrumb_names" aria-label="breadcrumb">
                <Link to="/">Home</Link> /
                <Link to={`/our-category/${data.categoryname}`}>{data.categoryname}</Link> /
                <Link to={`/our-category/subcategory-product/${data.subcategoryName}`}>
                  {data.subcategoryName}
                </Link>
                /<Link to="/">Product-Detail</Link>
              </Breadcrumbs>
            </nav>
          </Container>
        </div>
      </section>

      {loading ? (
        <ProductDetailSkeleton />
      ) : (
        <>
          <div className="detail">
            <Container style={{ marginTop: "1rem" }}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6} p={5} sx={{ padding: { xs: "2px", md: "10px", sm: "5px" } }}>
                  <Typography sx={{ padding: { xs: "1rem", md: "2rem", sm: "1rem" } }} style={{ border: "1px solid lightgray" }}>
                    <img
                      src={getImageUrl(selectedImage, 900)}
                      width={"100%"}
                      alt={data.productname || data.categoryname}
                      fetchPriority="high"
                      decoding="async"
                    />
                  </Typography>
                  <Grid container spacing={2} mt={2}>
                    {images.map((image, index) => (
                      <Grid item xs={3} key={index}>
                        <img
                          src={getImageUrl(image, 200)}
                          width={"100%"}
                          alt={`Thumbnail ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          style={{
                            cursor: "pointer",
                            border: selectedImage === image ? "2px solid blue" : "none",
                          }}
                          onClick={() => handleImageClick(image)}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
                <Grid item xs={12} md={6} sx={{ padding: { xs: "1rem", md: "2rem", sm: "1rem" } }}>
                  <Typography style={{ fontSize: "30px" }} className="name" mt={5} mb={3}>
                    <b>{data.productname}</b>
                  </Typography>
                  <Typography className="points" variant="body1" mb={3}>
                    {data.details}
                  </Typography>
                  <Button
                    onClick={handleAddToCart}
                    sx={{
                      position: "relative",
                      overflow: "hidden",
                      color: "white",
                      fontSize: "18px",
                      padding: "12px 25px",
                      borderRadius: "10px",
                      textTransform: "none",
                      backgroundColor: "#1976d2",
                      transition: "background 0.3s ease",
                      zIndex: 1,
                      "&:before": {
                        content: "\"\"",
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        width: "100%",
                        height: "100%",
                        backgroundColor: "#004ba0",
                        transition: "top 0.3s ease-in-out",
                        zIndex: -1,
                      },
                      "&:hover:before": {
                        top: 0,
                      },
                      "&:hover": {
                        color: "#fff",
                      },
                    }}
                  >
                    Add to Cart
                  </Button>
                </Grid>
              </Grid>
            </Container>
          </div>

          <Container>
            <Typography mt={5}>
              <Typography style={{ textAlign: "center", fontSize: "30px" }} mb={3}>
                <b>Details Of {data.productname}</b>
              </Typography>
              <div style={{ overflowX: "auto" }} dangerouslySetInnerHTML={{ __html: data.tableData }} />
            </Typography>
          </Container>
        </>
      )}
      <Product />
    </>
  );
};

export default ProductDetailPage;
