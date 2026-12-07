import { Container, Typography } from "@mui/material";
import React, { useEffect, useState } from "react";
import Slider from "react-slick";
import axios from "axios";
import { Link } from "react-router-dom";
import "./Product.css";
import { getOptimizedImageUrl } from "../../utils/cloudinary";
import { CarouselSkeleton } from "../Skeletons/ProductSkeleton";

const Product = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    axios
      .get("https://api.assortsmachinetools.com/api/new-lanch-product?limit=20", {
        signal: controller.signal,
      })
      .then((res) => {
        setData(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch((err) => {
        if (!axios.isCancel(err)) {
          console.error(err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const settings = {
    dots: true,
    autoplay: data.length > 1,
    infinite: data.length > 5,
    speed: 500,
    slidesToShow: 5,
    slidesToScroll: 1,
    responsive: [
      { breakpoint: 1024, settings: { slidesToShow: 3, infinite: data.length > 3 } },
      { breakpoint: 600, settings: { slidesToShow: 2, infinite: data.length > 2 } },
      { breakpoint: 480, settings: { slidesToShow: 1, infinite: data.length > 1 } },
    ],
  };

  return (
    <>
      <Typography
        sx={{
          textAlign: "center",
          color: "rgb(18, 80, 141)",
          fontWeight: 600,
          padding: "1rem",
          fontSize: { xs: "25px", md: "30px" },
        }}
      >
        New Launches
      </Typography>

      <div style={{ background: "#181d45", padding: "2rem" }}>
        <Container>
          {loading ? (
            <CarouselSkeleton count={5} />
          ) : data.length > 0 ? (
            <Slider {...settings}>
              {data.map((item) => (
                <div key={item._id}>
                  <Link to={`/our-category/category/product-name/${item._id}`}>
                    <div className="box">
                      <img
                        className="product"
                        src={getOptimizedImageUrl(item.image1, { width: 400 })}
                        alt={item.productname}
                        loading="lazy"
                        decoding="async"
                      />
                      <Typography
                        sx={{
                          fontSize: "16px",
                          fontWeight: 700,
                          padding: "8px",
                          textAlign: "center",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {item.productname}
                      </Typography>
                    </div>
                  </Link>
                </div>
              ))}
            </Slider>
          ) : null}
        </Container>
      </div>
    </>
  );
};

export default React.memo(Product);
